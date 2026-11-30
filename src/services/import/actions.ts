"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getActiveBusinessContext, requireAuthUser } from "@/lib/auth/session";
import { createInsForgeServerClient } from "@/lib/database/server";
import { getBusinessEntitlements } from "@/services/subscriptions/entitlements";

const customerRowSchema = z.object({
  fullName: z.string().trim().min(1, "Customer name is required.").max(160),
  email: z
    .string()
    .trim()
    .optional()
    .refine(
      (v) => !v || z.string().email().safeParse(v).success,
      "Invalid email address."
    ),
  phone: z.string().trim().max(50).optional(),
  address: z.string().trim().max(300).optional(),
  companyName: z.string().trim().max(160).optional(),
  notes: z.string().trim().max(1000).optional(),
});

const catalogRowSchema = z.object({
  name: z.string().trim().min(1, "Item name is required.").max(180),
  description: z.string().trim().max(1000).optional(),
  itemType: z.enum(["service", "product", "material", "labour"]).default("service"),
  pricingMethod: z
    .enum([
      "fixed",
      "hourly",
      "quantity",
      "material",
      "square_foot",
      "distance",
      "per_item",
      "percentage",
      "custom",
    ])
    .default("fixed"),
  unit: z.string().trim().min(1).max(30).default("unit"),
  unitPrice: z.coerce.number().nonnegative("Unit price cannot be negative."),
});

export interface CsvImportResult {
  ok: boolean;
  error?: string;
  imported: number;
  updated: number;
  skippedDuplicates: number;
  rowErrors: Array<{ row: number; message: string }>;
}

export async function importCustomersCsvAction(input: {
  rows: Array<Record<string, string>>;
  overwriteDuplicates: boolean;
}): Promise<CsvImportResult> {
  const user = await requireAuthUser();
  const context = await getActiveBusinessContext(user.id);
  if (!context) {
    return {
      ok: false,
      error: "Complete business onboarding first.",
      imported: 0,
      updated: 0,
      skippedDuplicates: 0,
      rowErrors: [],
    };
  }

  const entitlements = await getBusinessEntitlements(context.business.id);
  const insforge = await createInsForgeServerClient();

  const { data: existingCustomers } = await insforge.database
    .from("customers")
    .select("id, full_name, email")
    .eq("business_id", context.business.id);

  const byEmail = new Map<string, string>();
  const byName = new Map<string, string>();
  for (const c of existingCustomers ?? []) {
    if (c.email) byEmail.set(String(c.email).toLowerCase(), String(c.id));
    if (c.full_name) byName.set(String(c.full_name).toLowerCase(), String(c.id));
  }

  let currentTotal = existingCustomers?.length ?? 0;
  let imported = 0;
  let updated = 0;
  let skippedDuplicates = 0;
  const rowErrors: Array<{ row: number; message: string }> = [];

  for (let i = 0; i < input.rows.length; i++) {
    const raw = input.rows[i];
    const parsed = customerRowSchema.safeParse({
      fullName: raw.fullName ?? "",
      email: raw.email || undefined,
      phone: raw.phone || undefined,
      address: raw.address || undefined,
      companyName: raw.companyName || undefined,
      notes: raw.notes || undefined,
    });

    if (!parsed.success) {
      rowErrors.push({
        row: i + 1,
        message: parsed.error.issues[0]?.message ?? "Invalid row.",
      });
      continue;
    }

    const d = parsed.data;
    const dupId =
      (d.email ? byEmail.get(d.email.toLowerCase()) : undefined) ??
      byName.get(d.fullName.toLowerCase());

    if (dupId) {
      if (!input.overwriteDuplicates) {
        skippedDuplicates++;
        continue;
      }
      const { error } = await insforge.database
        .from("customers")
        .update({
          full_name: d.fullName,
          email: d.email ?? null,
          phone: d.phone ?? null,
          address: d.address ?? null,
          company_name: d.companyName ?? null,
          notes: d.notes ?? null,
        })
        .eq("id", dupId)
        .eq("business_id", context.business.id);

      if (error) {
        rowErrors.push({ row: i + 1, message: error.message });
      } else {
        updated++;
      }
      continue;
    }

    if (currentTotal >= entitlements.limits.customers) {
      rowErrors.push({
        row: i + 1,
        message: `Customer limit (${entitlements.limits.customers}) reached for your ${entitlements.planName} plan.`,
      });
      break;
    }

    const { data: inserted, error } = await insforge.database
      .from("customers")
      .insert([
        {
          business_id: context.business.id,
          customer_type: d.companyName ? "business" : "individual",
          full_name: d.fullName,
          company_name: d.companyName ?? null,
          email: d.email ?? null,
          phone: d.phone ?? null,
          address: d.address ?? null,
          notes: d.notes ?? null,
        },
      ])
      .select("id")
      .single();

    if (error || !inserted) {
      rowErrors.push({
        row: i + 1,
        message: error?.message ?? "Insert failed.",
      });
    } else {
      imported++;
      currentTotal++;
      if (d.email) byEmail.set(d.email.toLowerCase(), String(inserted.id));
      byName.set(d.fullName.toLowerCase(), String(inserted.id));
    }
  }

  revalidatePath("/dashboard/customers");
  return { ok: true, imported, updated, skippedDuplicates, rowErrors };
}

export async function importCatalogCsvAction(input: {
  rows: Array<Record<string, string>>;
  overwriteDuplicates: boolean;
}): Promise<CsvImportResult> {
  const user = await requireAuthUser();
  const context = await getActiveBusinessContext(user.id);
  if (!context) {
    return {
      ok: false,
      error: "Complete business onboarding first.",
      imported: 0,
      updated: 0,
      skippedDuplicates: 0,
      rowErrors: [],
    };
  }

  const insforge = await createInsForgeServerClient();
  const { data: existingItems } = await insforge.database
    .from("products_services")
    .select("id, name")
    .eq("business_id", context.business.id);

  const byName = new Map<string, string>();
  for (const item of existingItems ?? []) {
    if (item.name) byName.set(String(item.name).toLowerCase(), String(item.id));
  }

  let imported = 0;
  let updated = 0;
  let skippedDuplicates = 0;
  const rowErrors: Array<{ row: number; message: string }> = [];

  for (let i = 0; i < input.rows.length; i++) {
    const raw = input.rows[i];
    const normalizedType = (raw.itemType ?? "service").toLowerCase();
    const mappedType =
      normalizedType.includes("labor") || normalizedType.includes("labour")
        ? "labour"
        : normalizedType.includes("mat")
          ? "material"
          : normalizedType.includes("prod")
            ? "product"
            : "service";

    const normalizedMethod = (raw.pricingMethod ?? "fixed").toLowerCase();
    const mappedMethod = normalizedMethod.includes("hour")
      ? "hourly"
      : normalizedMethod.includes("sq")
        ? "square_foot"
        : normalizedMethod.includes("mat")
          ? "material"
          : normalizedMethod.includes("dist")
            ? "distance"
            : "fixed";

    const parsed = catalogRowSchema.safeParse({
      name: raw.name ?? "",
      description: raw.description || undefined,
      itemType: mappedType,
      pricingMethod: mappedMethod,
      unit: raw.unit || (mappedMethod === "hourly" ? "hour" : "unit"),
      unitPrice: String(raw.unitPrice ?? "0").replace(/[^0-9.]/g, "") || "0",
    });

    if (!parsed.success) {
      rowErrors.push({
        row: i + 1,
        message: parsed.error.issues[0]?.message ?? "Invalid catalog row.",
      });
      continue;
    }

    const d = parsed.data;
    const dupId = byName.get(d.name.toLowerCase());

    if (dupId) {
      if (!input.overwriteDuplicates) {
        skippedDuplicates++;
        continue;
      }
      const { error } = await insforge.database
        .from("products_services")
        .update({
          description: d.description ?? null,
          item_type: d.itemType,
          pricing_method: d.pricingMethod,
          unit: d.unit,
          unit_price: d.unitPrice,
        })
        .eq("id", dupId)
        .eq("business_id", context.business.id);

      if (error) {
        rowErrors.push({ row: i + 1, message: error.message });
      } else {
        updated++;
      }
      continue;
    }

    const { data: inserted, error } = await insforge.database
      .from("products_services")
      .insert([
        {
          business_id: context.business.id,
          name: d.name,
          description: d.description ?? null,
          item_type: d.itemType,
          pricing_method: d.pricingMethod,
          unit: d.unit,
          unit_price: d.unitPrice,
          is_taxable: true,
          is_active: true,
        },
      ])
      .select("id")
      .single();

    if (error || !inserted) {
      rowErrors.push({
        row: i + 1,
        message: error?.message ?? "Insert failed.",
      });
    } else {
      imported++;
      byName.set(d.name.toLowerCase(), String(inserted.id));
    }
  }

  revalidatePath("/dashboard/products");
  revalidatePath("/dashboard/pricing");
  return { ok: true, imported, updated, skippedDuplicates, rowErrors };
}
