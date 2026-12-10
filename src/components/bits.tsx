import { cn } from "@/lib/utils";

export type Tone = "ok" | "warn" | "danger" | "accent" | "neutral";

const TONES: Record<Tone, string> = {
  ok: "bg-ok/12 text-ok",
  warn: "bg-warn/14 text-warn",
  danger: "bg-danger/12 text-danger",
  accent: "bg-accent-soft text-accent",
  neutral: "bg-ink/6 text-ink-2",
};

export function Badge({ tone = "neutral", children, className }: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return <span className={cn("inline-flex h-[22px] items-center gap-1 whitespace-nowrap rounded-full px-2 text-[11.5px] font-medium", TONES[tone], className)}>{children}</span>;
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-lg border border-dashed border-line-strong px-4 py-6 text-center text-[13px] text-ink-3">{children}</p>;
}

export const selectClass = "h-8 rounded-lg border border-line-strong bg-surface px-2 text-[12.5px] outline-none focus:border-accent/60";

/** A product's colour as a dot. The colour is data (the product's own accent), not a token of this app. */
export function ProductDot({ color, className }: { color: string; className?: string }) {
  return <span aria-hidden className={cn("size-2.5 shrink-0 rounded-full ring-1 ring-line-strong", className)} style={{ background: color }} />;
}
