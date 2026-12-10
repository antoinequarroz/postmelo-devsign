"use client";

import { AlignCenterHorizontal, AlignCenterVertical, AlignEndHorizontal, AlignEndVertical, AlignHorizontalDistributeCenter, AlignStartHorizontal, AlignStartVertical, AlignVerticalDistributeCenter, BringToFront, Circle, Download, Eye, EyeOff, Frame, Image as ImageIcon, Lock, LockOpen, SendToBack, Slash, Square, StickyNote, TextAlignCenter, TextAlignEnd, TextAlignStart, Type } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Empty, selectClass } from "@/components/bits";
import { Button, Kbd } from "@/components/ui";
import { type Align, type DNode, type FileMeta, type Font, inside, type NodeType, PRESETS } from "@/lib/doc";
import type { AlignHow, Format } from "./editor";
import { PRODUCTS, product, TOKENS } from "@/lib/suite";
import { cn } from "@/lib/utils";
import { Color, Num, Section } from "./fields";

const ICONS: Record<NodeType, typeof Frame> = { frame: Frame, rect: Square, ellipse: Circle, text: Type, line: Slash, image: ImageIcon };
const iconButton = "press flex size-7 shrink-0 items-center justify-center rounded-md text-ink-3 outline-none hover:bg-ink/5 hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/50";

/** The left panel: the layers of the file (the top one first), or the suite's components to drop in. */
export function LeftPanel({
  nodes,
  sel,
  setSel,
  patch,
  onInsert,
}: {
  nodes: DNode[];
  sel: string[];
  setSel: (ids: string[]) => void;
  patch: (ids: string[], over: Partial<DNode>) => void;
  onInsert: (preset: (typeof PRESETS)[number]) => void;
}) {
  const [tab, setTab] = useState<"layers" | "components">("layers");
  const [renaming, setRenaming] = useState<string | null>(null);
  const frames = nodes.map((n, i) => ({ n, i })).filter(({ n }) => n.type === "frame");
  const nested = (n: DNode, i: number) => n.type !== "frame" && frames.some((f) => f.i < i && inside(n, f.n));

  return (
    <aside aria-label="Calques et composants" className="flex w-[232px] shrink-0 flex-col border-r border-line bg-bg-2/60 backdrop-blur-xl max-lg:hidden">
      <div role="tablist" className="flex gap-0.5 border-b border-line p-2">
        {(
          [
            ["layers", "Calques"],
            ["components", "Composants"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            onClick={() => setTab(value)}
            className={cn("press h-8 flex-1 rounded-lg text-[12.5px] outline-none focus-visible:ring-2 focus-visible:ring-accent/50", tab === value ? "bg-surface font-medium shadow-card" : "text-ink-2 hover:bg-ink/5")}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "layers" ? (
        <ul className="scroll-thin min-h-0 flex-1 overflow-y-auto p-2">
          {!nodes.length && <Empty>Choisis un outil en bas et dessine ton premier calque.</Empty>}
          {nodes
            .map((n, i) => ({ n, i }))
            .reverse()
            .map(({ n, i }) => {
              const Icon = ICONS[n.type];
              const active = sel.includes(n.id);
              return (
                <li key={n.id} className={cn("group flex h-8 items-center rounded-lg pr-0.5", nested(n, i) ? "pl-6" : "pl-2", active ? "bg-accent-soft" : "hover:bg-ink/5", !n.visible && "opacity-50")}>
                  <Icon className={cn("size-3.5 shrink-0", active ? "text-accent" : "text-ink-3")} strokeWidth={1.8} aria-hidden />
                  {renaming === n.id ? (
                    <input
                      autoFocus
                      defaultValue={n.name}
                      aria-label="Nom du calque"
                      onFocus={(e) => e.target.select()}
                      onBlur={(e) => {
                        setRenaming(null);
                        if (e.target.value.trim() && e.target.value !== n.name) patch([n.id], { name: e.target.value.trim() });
                      }}
                      onKeyDown={(e) => (e.key === "Enter" || e.key === "Escape") && (e.target as HTMLInputElement).blur()}
                      className="ml-2 h-6 min-w-0 flex-1 rounded border border-accent/60 bg-surface px-1 text-[12.5px] outline-none"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => setSel(e.shiftKey ? (active ? sel.filter((id) => id !== n.id) : [...sel, n.id]) : [n.id])}
                      onDoubleClick={() => setRenaming(n.id)}
                      title="Double-clic pour renommer"
                      className={cn("ml-2 h-full min-w-0 flex-1 truncate rounded text-left text-[12.5px] outline-none focus-visible:ring-2 focus-visible:ring-accent/50", n.type === "frame" && "font-medium", active ? "text-ink" : "text-ink-2")}
                    >
                      {n.name}
                    </button>
                  )}
                  <button type="button" onClick={() => patch([n.id], { locked: !n.locked })} aria-label={n.locked ? `Déverrouiller ${n.name}` : `Verrouiller ${n.name}`} aria-pressed={n.locked} className={cn(iconButton, !n.locked && "opacity-0 focus-visible:opacity-100 group-hover:opacity-100")}>
                    {n.locked ? <Lock className="size-3.5" strokeWidth={1.8} aria-hidden /> : <LockOpen className="size-3.5" strokeWidth={1.8} aria-hidden />}
                  </button>
                  <button type="button" onClick={() => patch([n.id], { visible: !n.visible })} aria-label={n.visible ? `Masquer ${n.name}` : `Afficher ${n.name}`} aria-pressed={!n.visible} className={cn(iconButton, n.visible && "opacity-0 focus-visible:opacity-100 group-hover:opacity-100")}>
                    {n.visible ? <Eye className="size-3.5" strokeWidth={1.8} aria-hidden /> : <EyeOff className="size-3.5" strokeWidth={1.8} aria-hidden />}
                  </button>
                </li>
              );
            })}
        </ul>
      ) : (
        <div className="scroll-thin min-h-0 flex-1 overflow-y-auto p-2">
          <p className="px-2 pb-2 pt-1 text-[11.5px] text-ink-3">Les composants du kit PostMelo, aux bonnes mesures. Un clic les pose au centre.</p>
          {PRESETS.map((preset) => (
            <button key={preset.name} type="button" onClick={() => onInsert(preset)} className="press flex w-full flex-col rounded-lg px-2 py-1.5 text-left outline-none hover:bg-ink/5 focus-visible:ring-2 focus-visible:ring-accent/50">
              <span className="text-[13px]">{preset.name}</span>
              <span className="text-[11.5px] text-ink-3">{preset.hint}</span>
            </button>
          ))}
        </div>
      )}
    </aside>
  );
}

const SHORTCUTS: [string, string][] = [
  ["Sélection", "V"],
  ["Cadre", "F"],
  ["Rectangle", "R"],
  ["Ellipse", "O"],
  ["Ligne", "L"],
  ["Texte", "T"],
  ["Main", "H ou espace"],
  ["Copier, coller", "⌘C ⌘V"],
  ["Dupliquer", "⌘D"],
  ["Copier en glissant", "⌥"],
  ["Garder les proportions", "⇧"],
  ["Premier plan, arrière-plan", "] ["],
  ["Annuler, rétablir", "⌘Z ⇧⌘Z"],
  ["Tout voir", "⇧1"],
];

const FRAMES: [string, number, number][] = [
  ["iPhone", 390, 844],
  ["iPad", 820, 1180],
  ["Bureau", 1440, 900],
  ["Fenêtre Mac", 1280, 800],
];

const ALIGNS: [AlignHow, string, typeof Frame][] = [
  ["left", "Aligner à gauche", AlignStartVertical],
  ["center", "Centrer horizontalement", AlignCenterVertical],
  ["right", "Aligner à droite", AlignEndVertical],
  ["top", "Aligner en haut", AlignStartHorizontal],
  ["middle", "Centrer verticalement", AlignCenterHorizontal],
  ["bottom", "Aligner en bas", AlignEndHorizontal],
  ["spread-x", "Répartir horizontalement (3 calques ou plus)", AlignHorizontalDistributeCenter],
  ["spread-y", "Répartir verticalement (3 calques ou plus)", AlignVerticalDistributeCenter],
];

const TEXT_ALIGNS: [Align, string, typeof Frame][] = [
  ["left", "Texte à gauche", TextAlignStart],
  ["center", "Texte centré", TextAlignCenter],
  ["right", "Texte à droite", TextAlignEnd],
];

function ExportButtons({ onExport, all }: { onExport: (format: Format) => void; all?: boolean }) {
  return (
    <div className="grid grid-cols-2 gap-1.5">
      {(["png", "svg"] as const).map((format) => (
        <Button key={format} size="sm" onClick={() => onExport(format)} aria-label={`${all ? "Tout exporter" : "Exporter"} en ${format.toUpperCase()}`}>
          <Download className="size-3.5" strokeWidth={1.8} aria-hidden />
          {format.toUpperCase()}
        </Button>
      ))}
    </div>
  );
}

/** A colour to pick in one click. The colour is the catalogue's data. */
function Swatches({ colors, onPick }: { colors: { name: string; value: string }[]; onPick: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {colors.map((c) => (
        <button key={c.name} type="button" onClick={() => onPick(c.value)} title={`${c.name} · ${c.value}`} aria-label={`${c.name}, ${c.value}`} className="press size-6 rounded-md outline-none ring-1 ring-line-strong focus-visible:ring-2 focus-visible:ring-accent" style={{ background: c.value }} />
      ))}
    </div>
  );
}

/** The right panel: the selected layers' properties, or the file's own when nothing is selected. */
export function Inspector({
  meta,
  setMeta,
  nodes,
  sel,
  patch,
  onExport,
  onAlign,
  onReorder,
}: {
  meta: FileMeta;
  setMeta: (over: Partial<Pick<FileMeta, "name" | "product" | "ticket">>) => void;
  nodes: DNode[];
  sel: string[];
  /** `key` groups quick changes of the same property (a colour being dragged) into one step of the history. */
  patch: (ids: string[], over: Partial<DNode>, key?: string) => void;
  onExport: (ids: string[] | null, format: Format) => void;
  onAlign: (how: AlignHow) => void;
  onReorder: (to: "front" | "back") => void;
}) {
  const selected = nodes.filter((n) => sel.includes(n.id));
  const p = product(meta.product);
  const palette = [{ name: `Accent ${p.name}, jour`, value: p.day }, { name: `Accent ${p.name}, nuit`, value: p.night }, ...TOKENS];
  const shell = "scroll-thin flex w-[264px] shrink-0 flex-col overflow-y-auto border-l border-line bg-bg-2/60 backdrop-blur-xl max-lg:hidden";
  const soon = () => toast("L'envoi vers StickUp n'est pas encore branché.");

  if (!selected.length) {
    return (
      <aside aria-label="Propriétés du fichier" className={shell}>
        <Section title="Fichier">
          <div className="flex flex-col gap-2">
            <label className="flex items-center gap-2 text-[12.5px] text-ink-2">
              <span className="w-16 shrink-0">Produit</span>
              <select value={meta.product} onChange={(e) => setMeta({ product: e.target.value })} className={cn(selectClass, "min-w-0 flex-1")}>
                {PRODUCTS.map((x) => (
                  <option key={x.slug} value={x.slug}>
                    {x.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2 text-[12.5px] text-ink-2">
              <span className="w-16 shrink-0">Ticket</span>
              <input defaultValue={meta.ticket ?? ""} key={meta.ticket} placeholder="LAM-42" onBlur={(e) => e.target.value.trim() !== (meta.ticket ?? "") && setMeta({ ticket: e.target.value.trim() || undefined })} onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()} className={cn(selectClass, "min-w-0 flex-1 font-mono uppercase placeholder:text-ink-3")} />
            </label>
          </div>
        </Section>
        <Section title={`Couleurs de ${p.name}`}>
          <Swatches colors={palette} onPick={(v) => navigator.clipboard?.writeText(v).then(() => toast(`${v} copié`))} />
          <p className="mt-2 text-[11.5px] text-ink-3">Un clic copie la valeur. Sélectionne un calque pour l&apos;appliquer.</p>
        </Section>
        <Section title="Export">
          <ExportButtons all onExport={(format) => onExport(null, format)} />
        </Section>
        <Section title="Raccourcis">
          <ul className="flex flex-col gap-1.5">
            {SHORTCUTS.map(([label, key]) => (
              <li key={label} className="flex items-center justify-between text-[12.5px] text-ink-2">
                {label}
                <Kbd>{key}</Kbd>
              </li>
            ))}
          </ul>
        </Section>
      </aside>
    );
  }

  const n = selected[0];
  const ids = selected.map((x) => x.id);
  const texts = selected.filter((x) => x.type === "text");
  const lines = selected.filter((x) => x.type === "line");
  const boxes = selected.filter((x) => x.type === "rect" || x.type === "frame" || x.type === "image");
  const frame = selected.length === 1 && n.type === "frame";
  const painted = selected.filter((x) => x.type !== "line" && x.type !== "image");
  const outlined = selected.filter((x) => x.type !== "text" && x.type !== "image");
  const set = (over: Partial<DNode>, key?: string) => patch(ids, over, key);

  return (
    <aside aria-label="Propriétés du calque" className={shell}>
      <div className="flex items-center gap-0.5 border-b border-line px-2 py-1.5">
        {ALIGNS.slice(0, 6).map(([how, label, Icon]) => (
          <button key={how} type="button" onClick={() => onAlign(how)} aria-label={label} title={label} className={iconButton}>
            <Icon className="size-3.5" strokeWidth={1.8} aria-hidden />
          </button>
        ))}
        <span className="flex-1" />
        {ALIGNS.slice(6).map(([how, label, Icon]) => (
          <button key={how} type="button" onClick={() => onAlign(how)} disabled={selected.length < 3} aria-label={label} title={label} className={cn(iconButton, "disabled:pointer-events-none disabled:opacity-30")}>
            <Icon className="size-3.5" strokeWidth={1.8} aria-hidden />
          </button>
        ))}
      </div>
      <Section
        title={selected.length > 1 ? `${selected.length} calques` : n.name}
        action={
          <span className="flex">
            <button type="button" onClick={() => onReorder("front")} aria-label="Mettre au premier plan" title="Premier plan ( ] )" className={iconButton}>
              <BringToFront className="size-3.5" strokeWidth={1.8} aria-hidden />
            </button>
            <button type="button" onClick={() => onReorder("back")} aria-label="Mettre à l'arrière-plan" title="Arrière-plan ( [ )" className={iconButton}>
              <SendToBack className="size-3.5" strokeWidth={1.8} aria-hidden />
            </button>
          </span>
        }
      >
        {frame && (
          <select aria-label="Taille d'écran" value="" onChange={(e) => e.target.value && set({ w: Number(e.target.value.split("x")[0]), h: Number(e.target.value.split("x")[1]) })} className={cn(selectClass, "mb-2 w-full")}>
            <option value="">Taille d&apos;écran…</option>
            {FRAMES.map(([label, w, h]) => (
              <option key={label} value={`${w}x${h}`}>
                {label} · {w} × {h}
              </option>
            ))}
          </select>
        )}
        {selected.length === 1 && (
          <div className="mb-2 grid grid-cols-2 gap-1.5">
            <Num label="X" title="Position horizontale" value={n.x} onCommit={(v) => set({ x: v })} />
            <Num label="Y" title="Position verticale" value={n.y} onCommit={(v) => set({ y: v })} />
            <Num label="L" title="Largeur" value={n.w} min={1} onCommit={(v) => set({ w: v })} />
            <Num label="H" title="Hauteur" value={n.h} min={1} onCommit={(v) => set({ h: v })} />
          </div>
        )}
        <div className="grid grid-cols-2 gap-1.5">
          {boxes.length > 0 && <Num label="Rayon" title="Rayon des coins" value={boxes[0].radius} min={0} max={1000} onCommit={(v) => patch(boxes.map((x) => x.id), { radius: v })} />}
          <Num label="Opacité" title="Opacité, de 0 à 100" value={n.opacity} min={0} max={100} onCommit={(v) => set({ opacity: v })} />
        </div>
      </Section>

      {painted.length > 0 && (
        <Section title={texts.length === painted.length ? "Couleur du texte" : "Remplissage"}>
          <Color title="Remplissage" value={painted[0].fill} onChange={(v) => patch(painted.map((x) => x.id), { fill: v }, "fill")} />
          <div className="mt-2.5">
            <Swatches colors={palette} onPick={(v) => patch(painted.map((x) => x.id), { fill: v })} />
          </div>
        </Section>
      )}

      {outlined.length > 0 && (
        <Section title={lines.length === outlined.length ? "Trait" : "Contour"}>
          <div className="flex items-center gap-1.5">
            <div className="min-w-0 flex-1">
              <Color title="Contour" value={outlined[0].stroke} onChange={(v) => patch(outlined.map((x) => x.id), { stroke: v, strokeWidth: v ? outlined[0].strokeWidth || 1 : 0 }, "stroke")} />
            </div>
            <div className="w-16">
              <Num label="" title="Épaisseur" value={outlined[0].strokeWidth} min={0} max={100} onCommit={(v) => patch(outlined.map((x) => x.id), { strokeWidth: v, stroke: outlined[0].stroke || "#181715" })} />
            </div>
          </div>
          {lines.length > 0 && (
            <>
              <div className="mt-2.5">
                <Swatches colors={palette} onPick={(v) => patch(lines.map((x) => x.id), { stroke: v })} />
              </div>
              <label className="mt-2.5 flex items-center gap-2 text-[12.5px] text-ink-2">
                <input type="checkbox" checked={!!lines[0].arrow} onChange={(e) => patch(lines.map((x) => x.id), { arrow: e.target.checked })} className="size-3.5 accent-[var(--accent)]" />
                Pointe de flèche
              </label>
            </>
          )}
        </Section>
      )}

      {texts.length > 0 && (
        <Section title="Texte">
          <div className="grid grid-cols-2 gap-1.5">
            <select aria-label="Police" value={texts[0].font ?? "sans"} onChange={(e) => patch(texts.map((x) => x.id), { font: e.target.value as Font })} className={cn(selectClass, "col-span-2")}>
              <option value="sans">Geist</option>
              <option value="serif">Instrument Serif</option>
              <option value="mono">Geist Mono</option>
            </select>
            <Num label="Taille" title="Taille du texte" value={texts[0].fontSize ?? 16} min={1} max={400} onCommit={(v) => patch(texts.map((x) => x.id), { fontSize: v })} />
            <select aria-label="Graisse" value={texts[0].weight ?? 400} onChange={(e) => patch(texts.map((x) => x.id), { weight: Number(e.target.value) })} className={selectClass}>
              <option value={400}>Normal</option>
              <option value={500}>Médium</option>
              <option value={600}>Demi-gras</option>
            </select>
          </div>
          <div role="radiogroup" aria-label="Alignement du texte" className="mt-1.5 flex gap-0.5">
            {TEXT_ALIGNS.map(([value, label, Icon]) => (
              <button key={value} type="button" role="radio" aria-checked={(texts[0].align ?? "left") === value} aria-label={label} title={label} onClick={() => patch(texts.map((x) => x.id), { align: value })} className={cn(iconButton, (texts[0].align ?? "left") === value && "bg-accent-soft text-accent")}>
                <Icon className="size-3.5" strokeWidth={1.8} aria-hidden />
              </button>
            ))}
          </div>
        </Section>
      )}

      <Section title="Suite PostMelo">
        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2 text-[12.5px] text-ink-2">
            <span className="w-16 shrink-0">Ticket</span>
            <input defaultValue={n.ticket ?? ""} key={`${n.id}:${n.ticket}`} placeholder="LAM-42" onBlur={(e) => e.target.value.trim() !== (n.ticket ?? "") && set({ ticket: e.target.value.trim().toUpperCase() || undefined })} onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()} className={cn(selectClass, "min-w-0 flex-1 font-mono uppercase placeholder:text-ink-3")} />
          </label>
          <Button size="sm" onClick={soon}>
            <StickyNote className="size-3.5" strokeWidth={1.8} aria-hidden />
            Envoyer sur StickUp
          </Button>
        </div>
      </Section>

      <Section title="Export">
        <ExportButtons onExport={(format) => onExport(ids, format)} />
      </Section>
    </aside>
  );
}
