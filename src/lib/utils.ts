export { default as cn } from "clsx";

export const APP_NAME = "DevSign";

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "?") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

/** "il y a 3 h", "hier", or the date. */
export function relative(iso: string) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "à l'instant";
  if (diff < 3600) return `il y a ${Math.floor(diff / 60)} min`;
  if (diff < 86_400) return `il y a ${Math.floor(diff / 3600)} h`;
  if (diff < 172_800) return "hier";
  return new Date(iso).toLocaleDateString("fr-CH", { day: "numeric", month: "short" });
}

export const uid = () => Math.random().toString(36).slice(2, 10);

/** The person signed in. Fictional until the PostMelo account is plugged in. */
export const ME = { id: "camille", name: "Camille Roux" };
