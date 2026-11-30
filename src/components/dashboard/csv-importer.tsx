"use client";

import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  importCatalogCsvAction,
  importCustomersCsvAction,
  type CsvImportResult,
} from "@/services/import/actions";

type ImportMode = "customers" | "catalog";

interface FieldDef {
  key: string;
  label: string;
  required?: boolean;
  aliases: string[];
}

const CUSTOMER_FIELDS: FieldDef[] = [
  { key: "fullName", label: "Customer Name", required: true, aliases: ["name", "full_name", "customer", "client", "contact"] },
  { key: "email", label: "Email Address", aliases: ["email", "e-mail", "email_address"] },
  { key: "phone", label: "Phone Number", aliases: ["phone", "mobile", "tel", "telephone"] },
  { key: "address", label: "Service Address", aliases: ["address", "street", "service_address", "location"] },
  { key: "companyName", label: "Company Name", aliases: ["company", "business", "organization"] },
  { key: "notes", label: "Notes", aliases: ["notes", "note", "comments"] },
];

const CATALOG_FIELDS: FieldDef[] = [
  { key: "name", label: "Item / Service Name", required: true, aliases: ["name", "item", "service", "product", "title"] },
  { key: "unitPrice", label: "Unit Price / Labor Rate", required: true, aliases: ["price", "unit_price", "rate", "cost", "amount"] },
  { key: "itemType", label: "Type (service / material / labour)", aliases: ["type", "item_type", "category"] },
  { key: "pricingMethod", label: "Pricing Method (fixed / hourly / sq ft)", aliases: ["method", "pricing_method", "billing"] },
  { key: "unit", label: "Unit (hour / sq ft / each)", aliases: ["unit", "uom"] },
  { key: "description", label: "Description", aliases: ["description", "desc", "details"] },
];

function parseCsvText(text: string): { headers: string[]; rows: string[][] } {
  const lines = text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .filter((l) => l.trim().length > 0);
  if (lines.length === 0) return { headers: [], rows: [] };

  const parseLine = (line: string): string[] => {
    const result: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === "," && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  };

  const headers = parseLine(lines[0]);
  const rows = lines.slice(1).map(parseLine);
  return { headers, rows };
}

function autoMapHeaders(headers: string[], fields: FieldDef[]): Record<string, string> {
  const mapping: Record<string, string> = {};
  for (const field of fields) {
    const match = headers.find((h) => {
      const low = h.toLowerCase().replace(/[^a-z0-9]/g, "");
      return field.aliases.some((a) => low.includes(a.replace(/[^a-z0-9]/g, "")));
    });
    if (match) mapping[field.key] = match;
  }
  return mapping;
}

export function CsvImporter() {
  const [mode, setMode] = useState<ImportMode>("customers");
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<string[][]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [overwriteDuplicates, setOverwriteDuplicates] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<CsvImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fields = mode === "customers" ? CUSTOMER_FIELDS : CATALOG_FIELDS;

  function handleModeChange(next: ImportMode) {
    setMode(next);
    setHeaders([]);
    setRawRows([]);
    setMapping({});
    setResult(null);
    setError(null);
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setResult(null);

    const text = await file.text();
    const parsed = parseCsvText(text);
    if (parsed.headers.length === 0 || parsed.rows.length === 0) {
      setError("CSV file must include a header row and at least one data row.");
      return;
    }
    setHeaders(parsed.headers);
    setRawRows(parsed.rows);
    setMapping(autoMapHeaders(parsed.headers, fields));
  }

  function downloadTemplate() {
    const content =
      mode === "customers"
        ? "Customer Name,Email,Phone,Service Address,Company Name,Notes\nAlex Rivera,alex@example.com,555-0102,420 Oak St Austin TX,,Prefers email quotes\n"
        : "Item Name,Unit Price,Type,Pricing Method,Unit,Description\nMaster Electrician Labor,95,labour,hourly,hour,Licensed electrical installation & troubleshooting\n200A Main Panel Kit,680,material,fixed,kit,200-amp copper busbar load center\n";
    const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download =
      mode === "customers"
        ? "quoventra-customers-template.csv"
        : "quoventra-pricing-catalog-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  function buildMappedRows(): Array<Record<string, string>> {
    return rawRows.map((row) => {
      const obj: Record<string, string> = {};
      for (const field of fields) {
        const headerName = mapping[field.key];
        if (!headerName) continue;
        const idx = headers.indexOf(headerName);
        if (idx >= 0) obj[field.key] = row[idx] ?? "";
      }
      return obj;
    });
  }

  async function handleImport() {
    setError(null);
    setResult(null);

    const missingRequired = fields.filter((f) => f.required && !mapping[f.key]);
    if (missingRequired.length > 0) {
      setError(
        `Please map required column(s): ${missingRequired.map((f) => f.label).join(", ")}`
      );
      return;
    }

    setSubmitting(true);
    try {
      const mapped = buildMappedRows();
      const res =
        mode === "customers"
          ? await importCustomersCsvAction({ rows: mapped, overwriteDuplicates })
          : await importCatalogCsvAction({ rows: mapped, overwriteDuplicates });
      setResult(res);
      if (!res.ok && res.error) setError(res.error);
    } finally {
      setSubmitting(false);
    }
  }

  const previewRows = buildMappedRows().slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-border bg-muted/50 p-1">
          <button
            type="button"
            onClick={() => handleModeChange("customers")}
            className={`rounded-md px-4 py-1.5 text-sm font-medium transition ${
              mode === "customers"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            1. Customers CSV
          </button>
          <button
            type="button"
            onClick={() => handleModeChange("catalog")}
            className={`rounded-md px-4 py-1.5 text-sm font-medium transition ${
              mode === "catalog"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            2. Materials &amp; Labor Rates CSV
          </button>
        </div>

        <Button type="button" variant="outline" size="sm" onClick={downloadTemplate}>
          <Download className="h-4 w-4" />
          Download Sample CSV
        </Button>
      </div>

      {/* Upload Box */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-primary" />
            Upload {mode === "customers" ? "Customers" : "Catalog & Pricing"} CSV
          </CardTitle>
          <CardDescription>
            Export a CSV from Jobber, Housecall Pro, Joist, QuickBooks, or Excel.
            You&apos;ll map columns and preview every row before anything is imported.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-border hover:border-primary/50 bg-muted/20 p-8 cursor-pointer transition">
            <Upload className="h-7 w-7 text-muted-foreground mb-2" />
            <span className="text-sm font-medium">
              Click to select a .csv file
            </span>
            <span className="text-xs text-muted-foreground mt-1">
              {rawRows.length > 0
                ? `Loaded ${rawRows.length} rows (${headers.length} columns)`
                : "UTF-8 CSV files supported"}
            </span>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          {error ? (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}

          {result ? (
            <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-4 space-y-2 text-sm">
              <div className="flex items-center gap-2 font-semibold text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                <span>Import Complete</span>
              </div>
              <div className="flex flex-wrap gap-3 text-xs">
                <Badge variant="secondary">Imported: {result.imported}</Badge>
                <Badge variant="secondary">Updated: {result.updated}</Badge>
                <Badge variant="secondary">
                  Skipped Duplicates: {result.skippedDuplicates}
                </Badge>
                {result.rowErrors.length > 0 ? (
                  <Badge variant="destructive">
                    Errors: {result.rowErrors.length}
                  </Badge>
                ) : null}
              </div>
              {result.rowErrors.length > 0 ? (
                <ul className="text-xs text-destructive space-y-1 pt-1">
                  {result.rowErrors.slice(0, 10).map((err) => (
                    <li key={`${err.row}-${err.message}`}>
                      Row {err.row}: {err.message}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Column Mapping & Preview */}
      {headers.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Map Columns &amp; Preview ({rawRows.length} rows)
            </CardTitle>
            <CardDescription>
              Verify column mappings below. Existing records are never overwritten
              unless you explicitly opt in.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {fields.map((field) => (
                <div key={field.key} className="space-y-1.5">
                  <Label className="text-xs">
                    {field.label}
                    {field.required ? (
                      <span className="text-destructive ml-1">*</span>
                    ) : null}
                  </Label>
                  <select
                    value={mapping[field.key] ?? ""}
                    onChange={(e) =>
                      setMapping((prev) => ({
                        ...prev,
                        [field.key]: e.target.value,
                      }))
                    }
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value="">— Ignore —</option>
                    {headers.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            {/* Preview Table */}
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    {fields.map((f) => (
                      <th key={f.key} className="px-3 py-2 text-left font-semibold">
                        {f.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {previewRows.map((row, idx) => (
                    <tr key={idx}>
                      {fields.map((f) => (
                        <td key={f.key} className="px-3 py-2 text-muted-foreground">
                          {row[f.key] || "—"}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-2">
              <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={overwriteDuplicates}
                  onChange={(e) => setOverwriteDuplicates(e.target.checked)}
                  className="rounded border-border"
                />
                <span>
                  Overwrite matching existing records (leave unchecked to safely
                  skip duplicates)
                </span>
              </label>

              <Button
                type="button"
                onClick={handleImport}
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Importing {rawRows.length} rows...
                  </>
                ) : (
                  `Confirm & Import ${rawRows.length} Rows`
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
