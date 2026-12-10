"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import { THEME_KEY } from "@/lib/theme-script";
import { cn } from "@/lib/utils";

export type Theme = "system" | "light" | "dark";
const listeners = new Set<() => void>();

function read(): Theme {
  try {
    const t = localStorage.getItem(THEME_KEY);
    return t === "light" || t === "dark" ? t : "system";
  } catch {
    return "system";
  }
}

export function setTheme(theme: Theme) {
  try {
    if (theme === "system") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, theme);
  } catch {}
  if (theme === "system") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
  for (const fn of listeners) fn();
}

export function useTheme() {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => void listeners.delete(fn);
    },
    read,
    () => "system" as Theme,
  );
}

const OPTIONS = [
  { value: "system", label: "Auto", Icon: Monitor },
  { value: "light", label: "Clair", Icon: Sun },
  { value: "dark", label: "Sombre", Icon: Moon },
] as const;

/** Auto / Clair / Sombre. `compact` shows the icons only (in the editor's top bar). */
export function ThemePicker({ compact }: { compact?: boolean }) {
  const theme = useTheme();
  return (
    <div role="radiogroup" aria-label="Thème" className="inline-flex gap-0.5 rounded-[10px] border border-line bg-bg-2/60 p-0.5">
      {OPTIONS.map(({ value, label, Icon }) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={theme === value}
          aria-label={compact ? `Thème ${label.toLowerCase()}` : undefined}
          title={compact ? `Thème ${label.toLowerCase()}` : undefined}
          onClick={() => setTheme(value)}
          className={cn(
            "press inline-flex h-8 items-center gap-1.5 rounded-lg text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-accent/50",
            compact ? "w-8 justify-center" : "px-3",
            theme === value ? "bg-surface text-ink shadow-card" : "text-ink-3 hover:text-ink",
          )}
        >
          <Icon className="size-3.5" strokeWidth={1.8} aria-hidden />
          {!compact && label}
        </button>
      ))}
    </div>
  );
}
