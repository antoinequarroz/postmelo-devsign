// The PostMelo suite, seen from DevSign.
// PRODUCTS is the catalogue DevSign designs for: each product's accent by day and by night (DESIGN.md, section 2).
// suiteApps() gives the apps menu next to the logo, same rules as in Orbi:
// <APP>_URL in .env gives another address, or "off" hides the app. SUITE_APPS=off hides the whole menu.

export type Product = {
  slug: string;
  name: string;
  /** What it is for, shown under its name. */
  role: string;
  /** Accent by day and by night. */
  day: string;
  night: string;
  /** Its usual address on postmelo.ch, when it has one. */
  url?: string;
  /** Whether its picto is in public/brand/<slug>/. */
  picto?: boolean;
};

export const PRODUCTS: Product[] = [
  { slug: "compte", name: "Compte", role: "Hub de la suite", day: "#12805c", night: "#5fd3a8" },
  { slug: "lamio", name: "Lamio", role: "Messagerie", day: "#6f42e6", night: "#a488ff", picto: true },
  { slug: "tickup", name: "TickUp", role: "Gestion de projet", day: "#181715", night: "#f3f1ec", url: "https://tickup.postmelo.ch", picto: true },
  { slug: "stickup", name: "StickUp", role: "Tableau blanc", day: "#f2b80c", night: "#f5c330", url: "https://stickup.postmelo.ch", picto: true },
  { slug: "cairn", name: "Cairn", role: "Notes et coffre", day: "#4f56e8", night: "#7c82ff", url: "https://cairn.postmelo.ch", picto: true },
  { slug: "metricove", name: "Metricove", role: "Réseaux sociaux", day: "#ff5a1f", night: "#ff5a1f", url: "https://metricove.postmelo.ch", picto: true },
  { slug: "alfred", name: "Alfred", role: "Calendrier et rendez-vous", day: "#2f5bff", night: "#4166f5", url: "https://alfred.postmelo.ch", picto: true },
  { slug: "orbi", name: "Orbi", role: "Suivi et alertes", day: "#c026a3", night: "#f173d1", url: "https://orbi.postmelo.ch", picto: true },
  { slug: "nino", name: "Nino Studio", role: "Studio", day: "#0b7480", night: "#4ec4cd" },
  { slug: "maya", name: "Maya Studio", role: "Studio", day: "#e5384a", night: "#ff6b78" },
  { slug: "devsign", name: "DevSign", role: "Design des apps", day: "#4d7c0f", night: "#a3e635", url: "https://devsign.postmelo.ch" },
];

export const product = (slug: string) => PRODUCTS.find((p) => p.slug === slug) ?? PRODUCTS[0];

export type SuiteApp = { slug: string; name: string; role: string; url: string };

const origin = (value: string) => {
  try {
    const u = new URL(value);
    return u.protocol === "https:" || u.protocol === "http:" ? u.origin : null;
  } catch {
    return null;
  }
};

/** The other apps of the suite that have a picto, in menu order. `self` is this app's slug, always left out. */
export function suiteApps(env: Record<string, string | undefined>, self: string): SuiteApp[] {
  if (env.SUITE_APPS?.trim().toLowerCase() === "off") return [];
  const apps: SuiteApp[] = [];
  for (const p of PRODUCTS) {
    if (p.slug === self || !p.picto) continue;
    const own = env[`${p.slug.toUpperCase()}_URL`]?.trim();
    if (own?.toLowerCase() === "off") continue;
    const url = own ? origin(own) : (p.url ?? null);
    if (url) apps.push({ slug: p.slug, name: p.name, role: p.role, url });
  }
  return apps;
}

/** The suite's shared tokens by day, offered as swatches in the editor. */
export const TOKENS = [
  { name: "bg", value: "#efede8" },
  { name: "bg-2", value: "#e7e4dd" },
  { name: "surface", value: "#fbfaf8" },
  { name: "surface-2", value: "#f4f2ee" },
  { name: "ink", value: "#181715" },
  { name: "ink-2", value: "#57544e" },
  { name: "ink-3", value: "#6b675f" },
  { name: "ok", value: "#1f9d55" },
  { name: "warn", value: "#c98a04" },
  { name: "danger", value: "#dc3a2f" },
];
