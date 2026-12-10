"use client";

import { ChevronLeft, Circle, Frame, Hand, Minus, MousePointer2, Plus, Redo2, Share2, Square, Type, Undo2 } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Badge, ProductDot } from "@/components/bits";
import { AppIcon } from "@/components/logo";
import { ThemePicker } from "@/components/theme-picker";
import { Avatar, Button } from "@/components/ui";
import { bounds, type DNode, type FileMeta, type PRESETS, toSvg, withChildren } from "@/lib/doc";
import { getFile, loadDoc, saveDoc, saveFile } from "@/lib/store";
import { product } from "@/lib/suite";
import { cn, uid } from "@/lib/utils";
import { Canvas, type Tool, type View } from "./canvas";
import { Inspector, LeftPanel } from "./panels";

const TOOLS: { tool: Tool; label: string; key: string; Icon: typeof Frame }[] = [
  { tool: "select", label: "Sélection", key: "V", Icon: MousePointer2 },
  { tool: "frame", label: "Cadre", key: "F", Icon: Frame },
  { tool: "rect", label: "Rectangle", key: "R", Icon: Square },
  { tool: "ellipse", label: "Ellipse", key: "O", Icon: Circle },
  { tool: "text", label: "Texte", key: "T", Icon: Type },
  { tool: "hand", label: "Main", key: "H", Icon: Hand },
];

const barButton = "press flex size-9 items-center justify-center rounded-lg text-ink-2 outline-none hover:bg-ink/5 hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/50 disabled:pointer-events-none disabled:opacity-35";

function download(name: string, svg: string) {
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export function Editor({ id }: { id: string }) {
  const [meta, setMetaState] = useState<FileMeta | null | undefined>(undefined);
  const [nodes, setNodesState] = useState<DNode[]>([]);
  const [sel, setSel] = useState<string[]>([]);
  const [tool, setTool] = useState<Tool>("select");
  const [view, setView] = useState<View>({ x: 0, y: 0, zoom: 1 });
  const [, setTick] = useState(0);
  const canvas = useRef<HTMLDivElement>(null);
  const current = useRef({ nodes, sel });
  current.current = { nodes, sel };
  const history = useRef({ past: [] as DNode[][], future: [] as DNode[][], key: "", at: 0 });
  const dirty = useRef(false);

  const fit = useCallback((list: DNode[]) => {
    const el = canvas.current;
    if (!el) return;
    const b = bounds(list.filter((n) => n.visible));
    if (!b.w || !b.h) return setView({ x: el.clientWidth / 2, y: el.clientHeight / 2, zoom: 1 });
    const zoom = Math.min(2, (el.clientWidth - 120) / b.w, (el.clientHeight - 160) / b.h);
    setView({ zoom, x: (el.clientWidth - b.w * zoom) / 2 - b.x * zoom, y: (el.clientHeight - b.h * zoom) / 2 - b.y * zoom });
  }, []);

  // The file lives in this browser: it is read once the page is there.
  useEffect(() => {
    const file = getFile(id);
    setMetaState(file);
    if (!file) return;
    const doc = loadDoc(file);
    setNodesState(doc);
  }, [id]);

  // Once the canvas is on screen, the whole file is brought into view.
  const ready = meta?.id;
  useEffect(() => {
    if (ready) fit(current.current.nodes);
  }, [ready, fit]);

  // Saved a moment after each change.
  useEffect(() => {
    if (!dirty.current || !meta) return;
    const t = setTimeout(() => {
      saveDoc(meta.id, nodes);
      saveFile(meta);
    }, 400);
    return () => clearTimeout(t);
  }, [nodes, meta]);

  /** Keeps the layers as they are now, to come back to with ⌘Z. Same `key` twice in a row, quickly: one step. */
  const snapshot = useCallback((key = "") => {
    const h = history.current;
    const now = Date.now();
    if (key && key === h.key && now - h.at < 800) return void (h.at = now);
    h.past = [...h.past.slice(-99), current.current.nodes];
    h.future = [];
    h.key = key;
    h.at = now;
    setTick((t) => t + 1);
  }, []);

  const setNodes = useCallback((fn: (nodes: DNode[]) => DNode[]) => {
    dirty.current = true;
    setNodesState(fn);
  }, []);

  const patch = useCallback(
    (ids: string[], over: Partial<DNode>, key?: string) => {
      snapshot(key ? `${key}:${ids.join()}` : "");
      setNodes((all) => all.map((n) => (ids.includes(n.id) ? { ...n, ...over } : n)));
    },
    [snapshot, setNodes],
  );

  const setMeta = (over: Partial<FileMeta>) => {
    dirty.current = true;
    setMetaState((m) => (m ? { ...m, ...over } : m));
  };

  const travel = useCallback(
    (from: "past" | "future") => {
      const h = history.current;
      const next = h[from].at(-1);
      if (!next) return;
      h[from] = h[from].slice(0, -1);
      h[from === "past" ? "future" : "past"].push(current.current.nodes);
      h.key = "";
      setNodes(() => next);
      setSel(current.current.sel.filter((id) => next.some((n) => n.id === id)));
    },
    [setNodes],
  );

  const remove = useCallback(() => {
    const { nodes, sel } = current.current;
    const ids = withChildren(nodes, sel);
    if (!ids.length) return;
    snapshot();
    setNodes((all) => all.filter((n) => !ids.includes(n.id)));
    setSel([]);
  }, [snapshot, setNodes]);

  const duplicate = useCallback(() => {
    const { nodes, sel } = current.current;
    const ids = withChildren(nodes, sel);
    if (!ids.length) return;
    const source = nodes.filter((n) => ids.includes(n.id));
    const frame = source.find((n) => n.type === "frame");
    const dx = frame ? frame.w + 80 : 16;
    const copies = source.map((n) => ({ ...n, id: uid(), x: n.x + dx, y: n.y + (frame ? 0 : 16) }));
    snapshot();
    setNodes((all) => [...all, ...copies]);
    setSel(copies.filter((_, i) => sel.includes(source[i].id)).map((n) => n.id));
  }, [snapshot, setNodes]);

  const zoomBy = (factor: number) => {
    const el = canvas.current;
    if (!el) return;
    const cx = el.clientWidth / 2;
    const cy = el.clientHeight / 2;
    setView((v) => {
      const zoom = Math.min(8, Math.max(0.05, v.zoom * factor));
      return { zoom, x: cx - ((cx - v.x) / v.zoom) * zoom, y: cy - ((cy - v.y) / v.zoom) * zoom };
    });
  };

  const insert = (preset: (typeof PRESETS)[number]) => {
    const el = canvas.current;
    if (!el || !meta) return;
    const p = product(meta.product);
    const x = Math.round((el.clientWidth / 2 - view.x) / view.zoom);
    const y = Math.round((el.clientHeight / 2 - view.y) / view.zoom);
    const added = preset.build(x, y, p.day, meta.product === "stickup" ? "#1e1602" : "#ffffff");
    snapshot();
    setNodes((all) => [...all, ...added]);
    setSel(added.map((n) => n.id));
    setTool("select");
  };

  const exportSvg = (ids: string[] | null) => {
    if (!meta) return;
    const all = current.current.nodes;
    const picked = ids ? all.filter((n) => withChildren(all, ids).includes(n.id)) : all;
    if (!picked.length) return void toast("Rien à exporter : le fichier est vide.");
    const one = ids?.length === 1 ? all.find((n) => n.id === ids[0]) : null;
    download(`${(one?.name ?? meta.name).replace(/[^\p{L}\p{N}]+/gu, "-")}.svg`, toSvg(picked, one?.type === "frame" ? one : undefined));
    toast("SVG exporté");
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target;
      if (t instanceof HTMLElement && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();
      const { nodes, sel } = current.current;
      if (mod && key === "z") return e.preventDefault(), travel(e.shiftKey ? "future" : "past");
      if (mod && key === "d") return e.preventDefault(), duplicate();
      if (mod && key === "a") return e.preventDefault(), setSel(nodes.filter((n) => n.visible && !n.locked).map((n) => n.id));
      if (mod) return;
      if (e.key === "Delete" || e.key === "Backspace") return remove();
      if (e.key === "Escape") return setSel([]), setTool("select");
      if (e.shiftKey && e.code === "Digit1") return fit(nodes);
      if (e.key === "+" || e.key === "=") return zoomBy(1.25);
      if (e.key === "-") return zoomBy(0.8);
      if (e.key.startsWith("Arrow") && sel.length) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
        const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
        const ids = withChildren(nodes, sel);
        snapshot(`nudge:${sel.join()}`);
        return setNodes((all) => all.map((n) => (ids.includes(n.id) && !n.locked ? { ...n, x: n.x + dx, y: n.y + dy } : n)));
      }
      const found = TOOLS.find((x) => x.key.toLowerCase() === key);
      if (found && !e.shiftKey) setTool(found.tool);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [travel, duplicate, remove, fit, snapshot, setNodes]);

  if (meta === undefined) return <div className="h-dvh" />;
  if (meta === null) {
    return (
      <div className="flex h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
        <h1 className="font-display text-[28px] leading-none">Ce fichier n&apos;est pas dans ce navigateur</h1>
        <p className="max-w-[420px] text-[13px] text-ink-3">Pour l&apos;instant, DevSign garde les fichiers sur l&apos;appareil où ils ont été créés. Reviens à tes fichiers pour en ouvrir un autre.</p>
        <Link href="/fichiers" className="press inline-flex h-9 items-center rounded-lg border border-line-strong bg-surface px-3.5 text-[13.5px] font-medium shadow-card hover:bg-surface-2">
          Voir mes fichiers
        </Link>
      </div>
    );
  }

  const p = product(meta.product);
  const h = history.current;

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className="relative z-10 flex h-12 shrink-0 items-center gap-2 border-b border-line bg-bg-2/60 px-2 backdrop-blur-xl">
        <Link href="/fichiers" aria-label="Retour aux fichiers" title="Retour aux fichiers" className="press flex h-9 items-center gap-1 rounded-lg pl-1 pr-2 outline-none hover:bg-ink/5 focus-visible:ring-2 focus-visible:ring-accent/50">
          <ChevronLeft className="size-4 text-ink-3" strokeWidth={1.8} aria-hidden />
          <AppIcon size={24} />
        </Link>
        <input
          aria-label="Nom du fichier"
          defaultValue={meta.name}
          onBlur={(e) => e.target.value.trim() && e.target.value.trim() !== meta.name && setMeta({ name: e.target.value.trim() })}
          onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
          className="h-8 w-56 min-w-0 rounded-lg border border-transparent bg-transparent px-2 text-[13.5px] font-medium outline-none hover:border-line-strong focus:border-accent/60 focus:bg-surface max-sm:w-32"
        />
        <Badge className="max-md:hidden">
          <ProductDot color={p.day} className="size-2" />
          {p.name}
        </Badge>
        {meta.ticket && <Badge className="font-mono max-md:hidden">{meta.ticket}</Badge>}

        <div className="flex-1" />

        <div className="flex -space-x-1.5 max-md:hidden" aria-label="Personnes sur ce fichier">
          {["Léa Martin", "Marc Dubois"].map((name) => (
            <Avatar key={name} id={name} name={name} size="sm" className="ring-2 ring-bg-2" />
          ))}
        </div>
        <div className="flex items-center max-sm:hidden">
          <button type="button" onClick={() => travel("past")} disabled={!h.past.length} aria-label="Annuler" title="Annuler (⌘Z)" className={barButton}>
            <Undo2 className="size-4" strokeWidth={1.8} aria-hidden />
          </button>
          <button type="button" onClick={() => travel("future")} disabled={!h.future.length} aria-label="Rétablir" title="Rétablir (⇧⌘Z)" className={barButton}>
            <Redo2 className="size-4" strokeWidth={1.8} aria-hidden />
          </button>
        </div>
        <div className="flex items-center rounded-[10px] border border-line bg-bg-2/60 max-sm:hidden">
          <button type="button" onClick={() => zoomBy(0.8)} aria-label="Dézoomer" title="Dézoomer (−)" className={cn(barButton, "size-8")}>
            <Minus className="size-3.5" strokeWidth={1.8} aria-hidden />
          </button>
          <button type="button" onClick={() => fit(nodes)} title="Tout voir (⇧1)" className="tabular press h-8 w-12 rounded-md text-[12.5px] text-ink-2 outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/50">
            {Math.round(view.zoom * 100)} %
          </button>
          <button type="button" onClick={() => zoomBy(1.25)} aria-label="Zoomer" title="Zoomer (+)" className={cn(barButton, "size-8")}>
            <Plus className="size-3.5" strokeWidth={1.8} aria-hidden />
          </button>
        </div>
        <ThemePicker compact />
        <Button variant="primary" onClick={() => navigator.clipboard?.writeText(location.href).then(() => toast("Lien copié. Le partage en équipe arrive avec le serveur de DevSign."))}>
          <Share2 className="size-4" strokeWidth={1.8} aria-hidden />
          <span className="max-sm:hidden">Partager</span>
        </Button>
      </header>

      <div className="flex min-h-0 flex-1">
        <LeftPanel nodes={nodes} sel={sel} setSel={setSel} patch={patch} onInsert={insert} />
        <div className="relative flex min-w-0 flex-1">
          <Canvas rootRef={canvas} nodes={nodes} sel={sel} setSel={setSel} tool={tool} setTool={setTool} view={view} setView={setView} setNodes={setNodes} snapshot={snapshot} />
          <div role="toolbar" aria-label="Outils" className="absolute bottom-5 left-1/2 flex -translate-x-1/2 gap-0.5 rounded-xl border border-line-strong bg-surface p-1 shadow-card">
            {TOOLS.map(({ tool: t, label, key, Icon }) => (
              <button
                key={t}
                type="button"
                onClick={() => setTool(t)}
                aria-label={label}
                aria-pressed={tool === t}
                title={`${label} (${key})`}
                className={cn("press flex size-9 items-center justify-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-accent/50", tool === t ? "bg-accent text-accent-ink" : "text-ink-2 hover:bg-ink/5 hover:text-ink")}
              >
                <Icon className="size-4" strokeWidth={1.8} aria-hidden />
              </button>
            ))}
          </div>
        </div>
        <Inspector meta={meta} setMeta={setMeta} nodes={nodes} sel={sel} patch={patch} onExport={exportSvg} />
      </div>
    </div>
  );
}
