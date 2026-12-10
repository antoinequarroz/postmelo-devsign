"use client";

import { Plus, Search, Ticket } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Badge, Empty, ProductDot } from "@/components/bits";
import { Avatar, Button, Field, inputClass, Modal, PageHeader } from "@/components/ui";
import { type FileMeta, toSvg } from "@/lib/doc";
import { createFile, listFiles, loadDoc } from "@/lib/store";
import { PRODUCTS, product } from "@/lib/suite";
import { ME, relative } from "@/lib/utils";

/** The first frame of a file, as a picture. */
function Thumb({ file }: { file: FileMeta }) {
  const src = useMemo(() => {
    const nodes = loadDoc(file);
    const frame = nodes.find((n) => n.type === "frame" && n.visible);
    return `data:image/svg+xml;utf8,${encodeURIComponent(toSvg(nodes, frame))}`;
  }, [file]);
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" draggable={false} className="max-h-full max-w-full rounded-md object-contain shadow-card ring-1 ring-line" />;
}

export function Files() {
  const router = useRouter();
  const filter = useSearchParams().get("produit");
  const [files, setFiles] = useState<FileMeta[] | null>(null);
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState(filter ?? "lamio");

  // The files live in this browser: they are read once the page is there.
  useEffect(() => setFiles(listFiles()), []);
  useEffect(() => {
    if (filter) setSlug(filter);
  }, [filter]);

  const shown = (files ?? []).filter((f) => (!filter || f.product === filter) && f.name.toLowerCase().includes(query.trim().toLowerCase()));
  const title = filter ? product(filter).name : "Fichiers";

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    const file = createFile(name.trim() || "Sans titre", slug, ME.name);
    router.push(`/f/${file.id}`);
  };

  return (
    <>
      <PageHeader title={title} subtitle={filter ? `Les maquettes de ${product(filter).name}` : "Les maquettes de toutes tes apps PostMelo"}>
        <label className="relative max-sm:hidden">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-ink-3" strokeWidth={1.8} aria-hidden />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Chercher un fichier" aria-label="Chercher un fichier" className={`${inputClass} !h-9 w-56 pl-8 !text-[13.5px]`} />
        </label>
        <Button variant="primary" onClick={() => setCreating(true)}>
          <Plus className="size-4" strokeWidth={1.8} aria-hidden />
          Nouveau fichier
        </Button>
      </PageHeader>

      <div className="px-7 py-6 max-md:px-4">
        {files && !shown.length ? (
          <Empty>{query ? "Aucun fichier ne porte ce nom. Essaie un autre mot." : "Pas encore de maquette ici. Crée ton premier fichier avec « Nouveau fichier »."}</Empty>
        ) : (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4">
            {shown.map((f, i) => {
              const p = product(f.product);
              return (
                <li key={f.id} className="rise" style={{ animationDelay: `${i * 30}ms` }}>
                  <Link href={`/f/${f.id}`} className="press group block overflow-hidden rounded-xl border border-line bg-surface shadow-card outline-none hover:border-line-strong focus-visible:ring-2 focus-visible:ring-accent/50">
                    <div className="flex aspect-[16/10] items-center justify-center border-b border-line bg-bg-2 p-4">
                      <Thumb file={f} />
                    </div>
                    <div className="flex flex-col gap-2 p-4">
                      <div className="flex items-center gap-2">
                        <span className="min-w-0 flex-1 truncate text-[14px] font-medium">{f.name}</span>
                        {f.ticket && (
                          <Badge>
                            <Ticket className="size-3" strokeWidth={1.8} aria-hidden />
                            {f.ticket}
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-[11.5px] text-ink-3">
                        <ProductDot color={p.day} />
                        <span>{p.name}</span>
                        <span aria-hidden>·</span>
                        <span className="min-w-0 flex-1 truncate">{relative(f.updatedAt)}</span>
                        <Avatar id={f.author} name={f.author} size="xs" />
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {creating && (
        <Modal title="Nouveau fichier" onClose={() => setCreating(false)}>
          <form onSubmit={create} className="flex flex-col gap-3">
            <Field label="Nom">
              <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Lamio · Réglages" className={inputClass} />
            </Field>
            <Field label="Produit" hint="Le fichier démarre avec les jetons de la suite et l'accent de ce produit.">
              <select value={slug} onChange={(e) => setSlug(e.target.value)} className={inputClass}>
                {PRODUCTS.map((p) => (
                  <option key={p.slug} value={p.slug}>
                    {p.name}
                  </option>
                ))}
              </select>
            </Field>
            <div className="mt-1 flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setCreating(false)}>
                Annuler
              </Button>
              <Button variant="primary">Créer</Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
