"use client";

import { Plus, Search, Ticket, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Badge, Empty, ProductDot } from "@/components/bits";
import { Avatar, Button, Field, inputClass, Modal, PageHeader } from "@/components/ui";
import type { FileMeta } from "@/lib/doc";
import { api } from "@/lib/store";
import { PRODUCTS, product } from "@/lib/suite";
import { cn, relative } from "@/lib/utils";

/** Deletes on the second click: the first one asks, without a browser dialog. */
function DeleteFile({ name, onConfirm }: { name: string; onConfirm: () => void }) {
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    if (!asking) return;
    const t = setTimeout(() => setAsking(false), 3500);
    return () => clearTimeout(t);
  }, [asking]);
  return (
    <button
      type="button"
      aria-label={asking ? `Confirmer la suppression de ${name}` : `Supprimer ${name}`}
      title={asking ? "Clique encore pour supprimer" : "Supprimer"}
      onClick={() => (asking ? onConfirm() : setAsking(true))}
      className={cn(
        "press absolute right-2 top-2 flex h-8 items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-2 text-[12.5px] shadow-card outline-none focus-visible:ring-2 focus-visible:ring-accent/50",
        asking ? "text-danger" : "text-ink-3 opacity-0 hover:text-ink focus-visible:opacity-100 group-hover:opacity-100",
      )}
    >
      <Trash2 className="size-3.5" strokeWidth={1.8} aria-hidden />
      {asking && "Confirmer"}
    </button>
  );
}

export function Files() {
  const router = useRouter();
  const filter = useSearchParams().get("produit");
  const [files, setFiles] = useState<FileMeta[] | null>(null);
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState(filter ?? "lamio");
  const [start, setStart] = useState<"blank" | "example">("blank");

  useEffect(() => {
    api<{ files: FileMeta[] }>("/api/files")
      .then((r) => setFiles(r.files))
      .catch((e) => {
        setFiles([]);
        toast.error((e as Error).message);
      });
  }, []);
  useEffect(() => {
    if (filter) setSlug(filter);
  }, [filter]);

  const shown = (files ?? []).filter((f) => (!filter || f.product === filter) && f.name.toLowerCase().includes(query.trim().toLowerCase()));
  const title = filter ? product(filter).name : "Fichiers";

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { file } = await api<{ file: FileMeta }>("/api/files", { json: { name, product: slug, start } });
      router.push(`/f/${file.id}`);
    } catch (err) {
      toast.error((err as Error).message);
      setBusy(false);
    }
  };

  const remove = async (file: FileMeta) => {
    try {
      await api(`/api/files/${file.id}`, { method: "DELETE" });
      setFiles((all) => (all ?? []).filter((f) => f.id !== file.id));
      toast(`« ${file.name} » supprimé`);
    } catch (err) {
      toast.error((err as Error).message);
    }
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
            {shown.map((f) => {
              const p = product(f.product);
              return (
                <li key={f.id} className="group relative">
                  <Link href={`/f/${f.id}`} className="press block overflow-hidden rounded-xl border border-line bg-surface shadow-card outline-none hover:border-line-strong focus-visible:ring-2 focus-visible:ring-accent/50">
                    <div className="flex aspect-[16/10] items-center justify-center border-b border-line bg-bg-2 p-4">
                      {f.thumb ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={`data:image/svg+xml;utf8,${encodeURIComponent(f.thumb)}`} alt="" draggable={false} className="max-h-full max-w-full rounded-md object-contain shadow-card ring-1 ring-line" />
                      ) : (
                        <span className="text-[12.5px] text-ink-3">Fichier vide</span>
                      )}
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
                  <DeleteFile name={f.name} onConfirm={() => remove(f)} />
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
            <Field label="Produit" hint="Ses couleurs sont proposées dans l'éditeur.">
              <select value={slug} onChange={(e) => setSlug(e.target.value)} className={inputClass}>
                {PRODUCTS.map((p) => (
                  <option key={p.slug} value={p.slug}>
                    {p.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Point de départ">
              <select value={start} onChange={(e) => setStart(e.target.value as "blank" | "example")} className={inputClass}>
                <option value="blank">Fichier vide</option>
                <option value="example">Écrans d&apos;exemple (bureau et mobile)</option>
              </select>
            </Field>
            <div className="mt-1 flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setCreating(false)}>
                Annuler
              </Button>
              <Button variant="primary" disabled={busy}>
                Créer
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
