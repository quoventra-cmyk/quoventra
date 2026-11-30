export type BaseTemplateLayout =
  | "executive_sidebar"
  | "classic_banner"
  | "modern_corporate"
  | "minimal_swiss"
  | "bold_split_header"
  | "centered_prestige"
  | "sleek_agency"
  | "compact_contractor"
  | "royal_bordered"
  | "nordic_stripe";

export type TemplateCategory =
  | "Executive"
  | "Trades & Construction"
  | "Modern & Minimal"
  | "Classic & Formal"
  | "Bold & Creative";

export interface DocumentTemplateDefinition {
  id: string;
  index: number;
  name: string;
  subtitle: string;
  category: TemplateCategory;
  baseLayout: BaseTemplateLayout;
  signatureColor: string;
  darkHeader?: boolean;
}

const CORE_LAYOUTS: Array<{
  id: BaseTemplateLayout;
  label: string;
  shortDesc: string;
  defaultCategory: TemplateCategory;
  defaultColor: string;
  darkHeader?: boolean;
}> = [
  {
    id: "executive_sidebar",
    label: "Executive Sidebar",
    shortDesc: "Bold header + structured client sidebar",
    defaultCategory: "Executive",
    defaultColor: "#2563eb",
  },
  {
    id: "classic_banner",
    label: "Classic Dual-Banner",
    shortDesc: "Top/bottom accent bars + 3-column details",
    defaultCategory: "Classic & Formal",
    defaultColor: "#1d4ed8",
  },
  {
    id: "modern_corporate",
    label: "Modern Corporate",
    shortDesc: "Shaded header band + crisp bordered grid",
    defaultCategory: "Executive",
    defaultColor: "#0f766e",
  },
  {
    id: "minimal_swiss",
    label: "Minimal Swiss",
    shortDesc: "Clean editorial grid + crisp typography",
    defaultCategory: "Modern & Minimal",
    defaultColor: "#334155",
  },
  {
    id: "bold_split_header",
    label: "Bold Split Header",
    shortDesc: "Two-tone contrast banner + structured summary",
    defaultCategory: "Bold & Creative",
    defaultColor: "#4f46e5",
  },
  {
    id: "centered_prestige",
    label: "Centered Prestige",
    shortDesc: "Centered logo crest + formal balance",
    defaultCategory: "Classic & Formal",
    defaultColor: "#0b2149",
  },
  {
    id: "sleek_agency",
    label: "Sleek Dark Studio",
    shortDesc: "Dark navy header + vibrant accent stripe",
    defaultCategory: "Bold & Creative",
    defaultColor: "#7c3aed",
    darkHeader: true,
  },
  {
    id: "compact_contractor",
    label: "Contractor Field Pro",
    shortDesc: "Compact job metadata + clear line items",
    defaultCategory: "Trades & Construction",
    defaultColor: "#d97706",
  },
  {
    id: "royal_bordered",
    label: "Royal Framed",
    shortDesc: "Full outer accent frame + prestige finish",
    defaultCategory: "Classic & Formal",
    defaultColor: "#1e3a8a",
  },
  {
    id: "nordic_stripe",
    label: "Nordic Clean Stripe",
    shortDesc: "Airy modern layout + top accent rule",
    defaultCategory: "Modern & Minimal",
    defaultColor: "#0284c7",
  },
];

// 9 additional curated editions x 10 layouts = 90 + 10 core = 100 distinct templates
const EDITION_THEMES: Array<{
  slug: string;
  label: string;
  subtitleSuffix: string;
  category: TemplateCategory;
  color: string;
  darkHeader?: boolean;
}> = [
  {
    slug: "construction",
    label: "Construction",
    subtitleSuffix: "Built for builders & general contractors",
    category: "Trades & Construction",
    color: "#c2410c",
  },
  {
    slug: "plumbing",
    label: "Plumbing Cobalt",
    subtitleSuffix: "Clean service breakdown for plumbing pros",
    category: "Trades & Construction",
    color: "#0369a1",
  },
  {
    slug: "electrical",
    label: "Electrical Volt",
    subtitleSuffix: "High-clarity layout for electrical quotes",
    category: "Trades & Construction",
    color: "#ca8a04",
  },
  {
    slug: "hvac",
    label: "HVAC Glacier",
    subtitleSuffix: "Structured equipment & labor invoicing",
    category: "Trades & Construction",
    color: "#0e7490",
  },
  {
    slug: "landscaping",
    label: "Landscaping Emerald",
    subtitleSuffix: "Fresh natural accent for outdoor trades",
    category: "Trades & Construction",
    color: "#047857",
  },
  {
    slug: "obsidian",
    label: "Obsidian Dark",
    subtitleSuffix: "High-contrast dark header studio edition",
    category: "Bold & Creative",
    color: "#1e293b",
    darkHeader: true,
  },
  {
    slug: "crimson",
    label: "Crimson Prestige",
    subtitleSuffix: "Distinctive crimson accent for standout brands",
    category: "Bold & Creative",
    color: "#be123c",
  },
  {
    slug: "slate_minimal",
    label: "Slate Minimal",
    subtitleSuffix: "Ultra-clean monochrome editorial finish",
    category: "Modern & Minimal",
    color: "#475569",
  },
  {
    slug: "maple_canadian",
    label: "Canadian Executive",
    subtitleSuffix: "Polished GST/HST-ready business layout",
    category: "Executive",
    color: "#b91c1c",
  },
];

function buildAllTemplates(): DocumentTemplateDefinition[] {
  const list: DocumentTemplateDefinition[] = [];
  let idx = 1;

  // First 10: preserve the exact original 9 IDs + nordic_stripe
  for (const layout of CORE_LAYOUTS) {
    list.push({
      id: layout.id,
      index: idx,
      name: `${idx}. ${layout.label}`,
      subtitle: layout.shortDesc,
      category: layout.defaultCategory,
      baseLayout: layout.id,
      signatureColor: layout.defaultColor,
      darkHeader: layout.darkHeader,
    });
    idx++;
  }

  // Next 90: 9 curated editions × 10 architectural layouts = 100 total templates
  for (const edition of EDITION_THEMES) {
    for (const layout of CORE_LAYOUTS) {
      list.push({
        id: `${layout.id}__${edition.slug}`,
        index: idx,
        name: `${idx}. ${edition.label} — ${layout.label}`,
        subtitle: edition.subtitleSuffix,
        category: edition.category,
        baseLayout: layout.id,
        signatureColor: edition.color,
        darkHeader: edition.darkHeader ?? layout.darkHeader,
      });
      idx++;
    }
  }

  return list;
}

export const DOCUMENT_TEMPLATE_STYLES: DocumentTemplateDefinition[] =
  buildAllTemplates();

export const DOCUMENT_TEMPLATE_STYLE_IDS: string[] =
  DOCUMENT_TEMPLATE_STYLES.map((t) => t.id);

export type DocumentTemplateStyle = string;

export const TEMPLATE_CATEGORIES: Array<"All" | TemplateCategory> = [
  "All",
  "Trades & Construction",
  "Executive",
  "Modern & Minimal",
  "Classic & Formal",
  "Bold & Creative",
];

const TEMPLATE_MAP = new Map<string, DocumentTemplateDefinition>(
  DOCUMENT_TEMPLATE_STYLES.map((t) => [t.id, t])
);

export function isValidDocumentTemplateStyle(value: string): boolean {
  return TEMPLATE_MAP.has(value);
}

export function resolveDocumentTemplate(
  id?: string | null
): DocumentTemplateDefinition {
  if (id && TEMPLATE_MAP.has(id)) {
    return TEMPLATE_MAP.get(id)!;
  }
  return DOCUMENT_TEMPLATE_STYLES[0];
}
