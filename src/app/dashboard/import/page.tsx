import { redirect } from "next/navigation";
import { CsvImporter } from "@/components/dashboard/csv-importer";
import { getActiveBusinessContext, requireAuthUser } from "@/lib/auth/session";

export default async function ImportDataPage() {
  const user = await requireAuthUser();
  const context = await getActiveBusinessContext(user.id);
  if (!context) {
    redirect("/dashboard/onboarding");
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Import Customers &amp; Pricing Catalog
        </h1>
        <p className="text-sm text-muted-foreground">
          Migrate customers, material catalogs, and labor rates into{" "}
          <span className="font-medium text-foreground">
            {context.business.name}
          </span>{" "}
          from Jobber, Housecall Pro, Joist, QuickBooks, or spreadsheets.
        </p>
      </div>

      <CsvImporter />
    </div>
  );
}
