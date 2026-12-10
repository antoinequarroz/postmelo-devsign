"use client";

import { FolderOpen, Library, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ProductDot } from "@/components/bits";
import { PRODUCTS } from "@/lib/suite";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/fichiers", label: "Fichiers", Icon: FolderOpen },
  { href: "/bibliotheque", label: "Bibliothèque", Icon: Library },
  { href: "/reglages", label: "Réglages", Icon: Settings },
];

const item = "press flex h-9 shrink-0 items-center gap-2.5 rounded-lg px-2.5 text-[13.5px] outline-none focus-visible:ring-2 focus-visible:ring-accent/50";

/** The sidebar's navigation: the pages, then the products of the suite as filters of the files. */
export function Nav() {
  const path = usePathname();
  const current = useSearchParams().get("produit");
  return (
    <>
      <nav aria-label="Navigation" className="flex gap-0.5 md:flex-col">
        {ITEMS.map(({ href, label, Icon }) => {
          const active = path.startsWith(href) && !(href === "/fichiers" && current);
          return (
            <Link key={href} href={href} aria-current={active ? "page" : undefined} className={cn(item, active ? "bg-surface font-medium shadow-card" : "text-ink-2 hover:bg-ink/5")}>
              <Icon className={cn("size-4", active ? "text-accent" : "text-ink-3")} strokeWidth={1.8} aria-hidden />
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-5 min-h-0 flex-1 overflow-y-auto max-md:hidden">
        <p className="px-2.5 pb-1.5 text-[11.5px] font-medium uppercase tracking-[0.06em] text-ink-3">Produits</p>
        {PRODUCTS.filter((p) => p.slug !== "devsign").map((p) => {
          const active = path === "/fichiers" && current === p.slug;
          return (
            <Link key={p.slug} href={`/fichiers?produit=${p.slug}`} aria-current={active ? "page" : undefined} className={cn(item, active ? "bg-surface font-medium shadow-card" : "text-ink-2 hover:bg-ink/5")}>
              <span className="flex size-4 items-center justify-center">
                <ProductDot color={p.day} />
              </span>
              <span className="truncate">{p.name}</span>
            </Link>
          );
        })}
      </div>
    </>
  );
}
