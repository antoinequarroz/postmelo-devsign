"use client";

import { Ban } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const box = "flex h-8 min-w-0 items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-2 focus-within:border-accent/60 focus-within:shadow-[0_0_0_3px_var(--accent-soft)]";

/** A number that is sent when the field is left, on Entrée, or with the arrow keys. */
export function Num({ label, title, value, onCommit, min = -100_000, max = 100_000 }: { label: string; title: string; value: number; onCommit: (v: number) => void; min?: number; max?: number }) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = String(Math.round(value * 100) / 100);
  const commit = (raw: string) => {
    setDraft(null);
    const v = Number(raw.replace(",", "."));
    if (raw.trim() !== "" && Number.isFinite(v) && v !== value) onCommit(Math.min(max, Math.max(min, v)));
  };
  return (
    <label className={box} title={title}>
      <span className="shrink-0 text-[11.5px] text-ink-3">{label}</span>
      <input
        aria-label={title}
        inputMode="decimal"
        className="tabular w-full min-w-0 bg-transparent text-[12.5px] outline-none"
        value={draft ?? shown}
        onFocus={(e) => e.target.select()}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={(e) => draft !== null && commit(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
            const step = (e.shiftKey ? 10 : 1) * (e.key === "ArrowUp" ? 1 : -1);
            commit(String(Number((draft ?? shown).replace(",", ".")) + step));
          }
        }}
      />
    </label>
  );
}

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const full = (hex: string) => (hex.length === 4 ? `#${[...hex.slice(1)].map((c) => c + c).join("")}` : hex).toLowerCase();

/** A colour of the drawing: picker, hex value, and "none". The colour shown is the designer's data. */
export function Color({ title, value, onChange }: { title: string; value: string; onChange: (v: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = (raw: string) => {
    setDraft(null);
    const v = raw.trim().startsWith("#") ? raw.trim() : `#${raw.trim()}`;
    if (HEX.test(v)) onChange(full(v));
  };
  return (
    <div className="flex items-center gap-1.5">
      <label className={cn(box, "flex-1")}>
        <span className="relative size-4 shrink-0 overflow-hidden rounded ring-1 ring-line-strong" style={{ background: value || "transparent" }}>
          {!value && <Ban className="absolute inset-0 size-4 text-ink-3" strokeWidth={1.8} aria-hidden />}
          <input type="color" aria-label={title} value={HEX.test(value) ? full(value) : "#000000"} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" />
        </span>
        <input
          aria-label={`${title}, valeur hexadécimale`}
          className="w-full min-w-0 bg-transparent font-mono text-[12px] uppercase outline-none placeholder:normal-case placeholder:text-ink-3"
          placeholder="Aucun"
          value={draft ?? value}
          onFocus={(e) => e.target.select()}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={(e) => draft !== null && commit(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
        />
      </label>
      <button
        type="button"
        onClick={() => onChange("")}
        disabled={!value}
        aria-label={`${title} : retirer`}
        title="Retirer"
        className="press flex size-8 shrink-0 items-center justify-center rounded-lg text-ink-3 outline-none hover:bg-ink/5 hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/50 disabled:opacity-30"
      >
        <Ban className="size-3.5" strokeWidth={1.8} aria-hidden />
      </button>
    </div>
  );
}

export function Section({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="border-b border-line px-3.5 py-3.5 last:border-0">
      <div className="mb-2.5 flex h-5 items-center">
        <h3 className="flex-1 text-[12px] font-medium text-ink-2">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}
