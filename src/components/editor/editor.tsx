"use client";

import { Check, ChevronLeft, Circle, CloudOff, Frame, Hand, ImagePlus, LoaderCircle, Minus, MousePointer2, Plus, Redo2, Share2, Slash, Square, Type, Undo2 } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Badge, ProductDot } from "@/components/bits";
import { AppIcon } from "@/components/logo";
import { ThemePicker } from "@/components/theme-picker";
import { Button } from "@/components/ui";
import { type Box, bounds, type DNode, type FileMeta, inside, makeNode, type PRESETS, toSvg, withChildren } from "@/lib/doc";
import { ApiError, api } from "@/lib/store";
import { product } from "@/lib/suite";
import { cn, uid } from "@/lib/utils";
import { Canvas, type Tool, type View } from "./canvas";
import { Inspector, LeftPanel } from "./panels";

const TOOLS: { tool: Tool; label: string; key: string; Icon: typeof Frame }[] = [
  { tool: "select", label: "Sélection", key: "V", Icon: MousePointer2 },
  { tool: "frame", label: "Cadre", key: "F", Icon: Frame },
  { tool: "rect", label: "Rectangle", key: "R", Icon: Square },
  { tool: "ellipse", label: "Ellipse", key: "O", Icon: Circle },
  { tool: "line", label: "Ligne", key: "L", Icon: Slash },
  { tool: "text", label: "Texte", key: "T", Icon: Type },
  { tool: "hand", label: "Main", key: "H", Icon: Hand },
];

export type AlignHow = "left" | "center" | "right" | "top" | "middle" | "bottom" | "spread-x" | "spread-y";
export type Format = "svg" | "png";

const CLIPBOARD = "devsign:clipboard";
const barButton = "press flex size-9 items-center justify-center rounded-lg text-ink-2 outline-none hover:bg-ink/5 hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/50 disabled:pointer-events-none disabled:opacity-35";
const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);

function download(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const dataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

/** The layers as a PNG, twice the size for sharp screens. A picture drawn from an SVG cannot fetch anything: images go in as data. */
async function toPng(nodes: DNode[], box: Box): Promise<Blob> {
  const inlined = await Promise.all(nodes.map(async (n) => (n.type === "image" && n.src ? { ...n, src: await dataUrl(await (await fetch(n.src)).blob()) } : n)));
  const img = new Image();
  img.src = `data:image/svg+xml;utf8,${encodeURIComponent(toSvg(inlined, box))}`;
  await img.decode();
  const scale = Math.min(2, 8000 / Math.max(box.w, box.h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(box.w * scale));
  canvas.height = Math.max(1, Math.round(box.h * scale));
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG impossible"))), "image/png"));
}

const imageSize = (file: Blob) =>
  createImageBitmap(file).then(
    (b) => ({ w: b.width, h: b.height }),
    () => ({ w: 400, h: 300 }),
  );

export function Editor({ id }: { id: string }) {
  const [meta, setMetaState] = useState<FileMeta | null | undefined>(undefined);
  const [nodes, setNodesState] = useState<DNode[]>([]);
  const [sel, setSel] = useState<string[]>([]);
  const [tool, setTool] = useState<Tool>("select");
  const [view, setView] = useState<View>({ x: 0, y: 0, zoom: 1 });
  const [status, setStatus] = useState<"saved" | "saving" | "offline">("saved");
  const [, setTick] = useState(0);
  const canvas = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const current = useRef({ nodes, sel, view });
  current.current = { nodes, sel, view };
  const history = useRef({ past: [] as DNode[][], future: [] as DNode[][], key: "", at: 0 });
  const sync = useRef({ rev: 0, dirty: false, saving: false });

  const fit = useCallback((list: DNode[]) => {
    const el = canvas.current;
    if (!el) return;
    const b = bounds(list.filter((n) => n.visible));
    if (!b.w || !b.h) return setView({ x: el.clientWidth / 2 - 195, y: 80, zoom: 1 });
    const zoom = Math.min(2, (el.clientWidth - 120) / b.w, (el.clientHeight - 160) / b.h);
    setView({ zoom, x: (el.clientWidth - b.w * zoom) / 2 - b.x * zoom, y: (el.clientHeight - b.h * zoom) / 2 - b.y * zoom });
  }, []);

  /** Reads the file from the server. `quiet` is a refresh after a change made elsewhere (Claude, another tab). */
  const load = useCallback(
    async (quiet = false) => {
      try {
        const { file } = await api<{ file: FileMeta & { nodes: DNode[] } }>(`/api/files/${id}`);
        const { nodes: list, ...rest } = file;
        sync.current.rev = rest.rev;
        sync.current.dirty = false;
        setMetaState(rest);
        setNodesState(list);
        if (quiet) setSel((ids) => ids.filter((x) => list.some((n) => n.id === x)));
      } catch (e) {
        if (!quiet) setMetaState(null);
        if (!(e instanceof ApiError && e.status === 404)) toast.error((e as Error).message);
      }
    },
    [id],
  );

  useEffect(() => void load(), [load]);

  // Once the canvas is on screen, the whole file is brought into view.
  const ready = meta?.id;
  useEffect(() => {
    if (ready) fit(current.current.nodes);
  }, [ready, fit]);

  const save = useCallback(async () => {
    const s = sync.current;
    if (s.saving || !s.dirty) return;
    s.saving = true;
    s.dirty = false;
    setStatus("saving");
    let failed = false;
    try {
      const { file } = await api<{ file: FileMeta }>(`/api/files/${id}`, { method: "PATCH", json: { nodes: current.current.nodes, baseRev: s.rev } });
      s.rev = file.rev;
      setStatus("saved");
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) {
        toast("Ce fichier a changé ailleurs : il a été rechargé avec la dernière version.");
        history.current = { past: [], future: [], key: "", at: 0 };
        await load(true);
        setStatus("saved");
      } else {
        failed = true;
        s.dirty = true;
        setStatus("offline");
        setTimeout(() => void save(), 4000);
      }
    } finally {
      s.saving = false;
      if (s.dirty && !failed) setTimeout(() => void save(), 0);
    }
  }, [id, load]);

  // Saved a moment after each change.
  useEffect(() => {
    if (!sync.current.dirty) return;
    const t = setTimeout(() => void save(), 500);
    return () => clearTimeout(t);
  }, [nodes, save]);

  // Changes made elsewhere (Claude through the connector, another tab) are picked up within seconds.
  useEffect(() => {
    const t = setInterval(async () => {
      const s = sync.current;
      if (document.hidden || s.dirty || s.saving || !s.rev) return;
      try {
        const { rev } = await api<{ rev: number }>(`/api/files/${id}?rev=1`);
        if (rev !== s.rev && !s.dirty && !s.saving) await load(true);
      } catch {}
    }, 2500);
    return () => clearInterval(t);
  }, [id, load]);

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
    sync.current.dirty = true;
    setNodesState(fn);
  }, []);

  const patch = useCallback(
    (ids: string[], over: Partial<DNode>, key?: string) => {
      snapshot(key ? `${key}:${ids.join()}` : "");
      setNodes((all) => all.map((n) => (ids.includes(n.id) ? { ...n, ...over } : n)));
    },
    [snapshot, setNodes],
  );

  const setMeta = (over: Partial<Pick<FileMeta, "name" | "product" | "ticket">>) => {
    setMetaState((m) => (m ? { ...m, ...over } : m));
    api(`/api/files/${id}`, { method: "PATCH", json: { ...over, ...("ticket" in over ? { ticket: over.ticket ?? null } : {}) } }).catch((e) => toast.error((e as Error).message));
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
      setSel(current.current.sel.filter((x) => next.some((n) => n.id === x)));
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

  /** Adds copies of layers on top and selects them. */
  const addCopies = useCallback(
    (source: DNode[], dx: number, dy: number, keep?: string[]) => {
      const copies = source.map((n) => ({ ...n, id: uid(), x: n.x + dx, y: n.y + dy }));
      snapshot();
      setNodes((all) => [...all, ...copies]);
      setSel(copies.filter((_, i) => !keep || keep.includes(source[i].id)).map((n) => n.id));
      setTool("select");
    },
    [snapshot, setNodes],
  );

  const duplicate = useCallback(() => {
    const { nodes, sel } = current.current;
    const source = nodes.filter((n) => withChildren(nodes, sel).includes(n.id));
    if (!source.length) return;
    const frame = source.find((n) => n.type === "frame");
    addCopies(source, frame ? frame.w + 80 : 16, frame ? 0 : 16, sel);
  }, [addCopies]);

  const copy = useCallback(() => {
    const { nodes, sel } = current.current;
    const source = nodes.filter((n) => withChildren(nodes, sel).includes(n.id));
    if (!source.length) return false;
    try {
      localStorage.setItem(CLIPBOARD, JSON.stringify({ file: id, nodes: source }));
    } catch {}
    return true;
  }, [id]);

  const viewCenter = () => {
    const el = canvas.current;
    const { view } = current.current;
    return el ? { x: (el.clientWidth / 2 - view.x) / view.zoom, y: (el.clientHeight / 2 - view.y) / view.zoom } : { x: 0, y: 0 };
  };

  /** Pastes what was copied in DevSign: next to the original in the same file, at the centre of the view from another one. */
  const pasteLayers = useCallback(() => {
    try {
      const clip = JSON.parse(localStorage.getItem(CLIPBOARD) ?? "null") as { file: string; nodes: DNode[] } | null;
      if (!clip?.nodes?.length) return;
      const b = bounds(clip.nodes);
      const c = viewCenter();
      const here = clip.file === id && current.current.nodes.some((n) => clip.nodes.some((x) => x.id === n.id));
      addCopies(clip.nodes, here ? 16 : Math.round(c.x - b.x - b.w / 2), here ? 16 : Math.round(c.y - b.y - b.h / 2));
    } catch {}
  }, [id, addCopies]);

  /** Sends image files to the server and drops them as layers, centred on `at`. */
  const addImages = useCallback(
    async (files: File[], at: { x: number; y: number }) => {
      const added: DNode[] = [];
      for (const [i, file] of files.entries()) {
        try {
          const [{ src }, size] = await Promise.all([api<{ src: string }>("/api/assets", { body: file, headers: { "Content-Type": file.type } }), imageSize(file)]);
          const k = Math.min(1, 800 / Math.max(size.w, size.h));
          const [w, h] = [Math.round(size.w * k), Math.round(size.h * k)];
          added.push(makeNode("image", Math.round(at.x - w / 2) + i * 24, Math.round(at.y - h / 2) + i * 24, w, h, { name: file.name.replace(/\.\w+$/, "").slice(0, 60) || "Image", src, fill: "" }));
        } catch (e) {
          toast.error((e as Error).message);
        }
      }
      if (!added.length) return;
      snapshot();
      setNodes((all) => [...all, ...added]);
      setSel(added.map((n) => n.id));
      setTool("select");
    },
    [snapshot, setNodes],
  );

  /** Moves the selection to the very front or the very back, keeping its own order. */
  const reorder = useCallback(
    (to: "front" | "back") => {
      const { nodes, sel } = current.current;
      const ids = withChildren(nodes, sel);
      if (!ids.length) return;
      const picked = nodes.filter((n) => ids.includes(n.id));
      const rest = nodes.filter((n) => !ids.includes(n.id));
      snapshot();
      setNodes(() => (to === "front" ? [...rest, ...picked] : [...picked, ...rest]));
    },
    [snapshot, setNodes],
  );

  /** Aligns the selection on its own bounds; one layer alone aligns in the frame around it. */
  const align = useCallback(
    (how: AlignHow) => {
      const { nodes, sel } = current.current;
      const picked = nodes.filter((n) => sel.includes(n.id) && !n.locked);
      if (!picked.length) return;
      const moves = new Map<string, { dx: number; dy: number }>();
      if (how === "spread-x" || how === "spread-y") {
        if (picked.length < 3) return;
        const x = how === "spread-x";
        const sorted = [...picked].sort((a, b) => (x ? a.x - b.x : a.y - b.y));
        const b = bounds(picked);
        const gap = ((x ? b.w : b.h) - sorted.reduce((sum, n) => sum + (x ? n.w : n.h), 0)) / (sorted.length - 1);
        let at = x ? b.x : b.y;
        for (const n of sorted) {
          moves.set(n.id, { dx: x ? Math.round(at - n.x) : 0, dy: x ? 0 : Math.round(at - n.y) });
          at += (x ? n.w : n.h) + gap;
        }
      } else {
        const around = picked.length === 1 ? nodes.filter((f) => f.type === "frame" && f.id !== picked[0].id && inside(picked[0], f)).at(-1) : null;
        if (picked.length === 1 && !around) return void toast("Pose ce calque dans un cadre, ou sélectionne plusieurs calques, pour l'aligner.");
        const b = around ?? bounds(picked);
        for (const n of picked) {
          const dx = how === "left" ? b.x - n.x : how === "center" ? b.x + b.w / 2 - (n.x + n.w / 2) : how === "right" ? b.x + b.w - (n.x + n.w) : 0;
          const dy = how === "top" ? b.y - n.y : how === "middle" ? b.y + b.h / 2 - (n.y + n.h / 2) : how === "bottom" ? b.y + b.h - (n.y + n.h) : 0;
          moves.set(n.id, { dx: Math.round(dx), dy: Math.round(dy) });
        }
      }
      // What sits in a moved frame follows it.
      for (const n of picked) if (n.type === "frame") for (const c of withChildren(nodes, [n.id])) if (!moves.has(c)) moves.set(c, moves.get(n.id)!);
      snapshot();
      setNodes((all) => all.map((n) => (moves.has(n.id) ? { ...n, x: n.x + moves.get(n.id)!.dx, y: n.y + moves.get(n.id)!.dy } : n)));
    },
    [snapshot, setNodes],
  );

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
    if (!meta) return;
    const p = product(meta.product);
    const c = viewCenter();
    const added = preset.build(Math.round(c.x), Math.round(c.y), p.day, meta.product === "stickup" ? "#1e1602" : "#ffffff");
    snapshot();
    setNodes((all) => [...all, ...added]);
    setSel(added.map((n) => n.id));
    setTool("select");
  };

  const exportAs = async (ids: string[] | null, format: Format) => {
    if (!meta) return;
    const all = current.current.nodes;
    const picked = ids ? all.filter((n) => withChildren(all, ids).includes(n.id)) : all;
    if (!picked.some((n) => n.visible)) return void toast("Rien à exporter : aucun calque visible.");
    const one = ids?.length === 1 ? all.find((n) => n.id === ids[0]) : null;
    const box = one?.type === "frame" ? one : bounds(picked.filter((n) => n.visible));
    const name = (one?.name ?? meta.name).replace(/[^\p{L}\p{N}]+/gu, "-");
    try {
      if (format === "png") download(`${name}.png`, await toPng(picked, box));
      else download(`${name}.svg`, new Blob([toSvg(picked, box)], { type: "image/svg+xml" }));
      toast(format === "png" ? "PNG exporté" : "SVG exporté");
    } catch {
      toast.error("L'export a échoué. Réessaie, ou exporte en SVG.");
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (typing(e.target)) return;
      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();
      const { nodes, sel } = current.current;
      if (mod && key === "z") return e.preventDefault(), travel(e.shiftKey ? "future" : "past");
      if (mod && key === "d") return e.preventDefault(), duplicate();
      if (mod && key === "a") return e.preventDefault(), setSel(nodes.filter((n) => n.visible && !n.locked).map((n) => n.id));
      if (mod && key === "c") return void copy();
      if (mod && key === "x") return void (copy() && remove());
      if (mod) return;
      if (e.key === "Delete" || e.key === "Backspace") return remove();
      if (e.key === "Escape") return setSel([]), setTool("select");
      if (e.shiftKey && e.code === "Digit1") return fit(nodes);
      if (e.key === "+" || e.key === "=") return zoomBy(1.25);
      if (e.key === "-") return zoomBy(0.8);
      if (e.key === "]") return reorder("front");
      if (e.key === "[") return reorder("back");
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
    // ⌘V: an image from the clipboard becomes a layer; otherwise, the layers copied in DevSign.
    const onPaste = (e: ClipboardEvent) => {
      if (typing(e.target)) return;
      const images = [...(e.clipboardData?.files ?? [])].filter((f) => f.type.startsWith("image/"));
      e.preventDefault();
      if (images.length) void addImages(images, viewCenter());
      else pasteLayers();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("paste", onPaste);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("paste", onPaste);
    };
  }, [travel, duplicate, remove, fit, snapshot, setNodes, copy, pasteLayers, addImages, reorder]);

  // Leaving with changes not yet on the server asks first.
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => sync.current.dirty && e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  if (meta === undefined) return <div className="h-dvh" />;
  if (meta === null) {
    return (
      <div className="flex h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
        <h1 className="font-display text-[28px] leading-none">Ce fichier n&apos;existe plus</h1>
        <p className="max-w-[420px] text-[13px] text-ink-3">Il a peut-être été supprimé. Reviens à tes fichiers pour en ouvrir un autre.</p>
        <Link href="/fichiers" className="press inline-flex h-9 items-center rounded-lg border border-line-strong bg-surface px-3.5 text-[13.5px] font-medium shadow-card hover:bg-surface-2">
          Voir mes fichiers
        </Link>
      </div>
    );
  }

  const p = product(meta.product);
  const h = history.current;
  const StatusIcon = status === "saved" ? Check : status === "saving" ? LoaderCircle : CloudOff;

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className="relative z-10 flex h-12 shrink-0 items-center gap-2 border-b border-line bg-bg-2/60 px-2 backdrop-blur-xl">
        <Link href="/fichiers" aria-label="Retour aux fichiers" title="Retour aux fichiers" className="press flex h-9 items-center gap-1 rounded-lg pl-1 pr-2 outline-none hover:bg-ink/5 focus-visible:ring-2 focus-visible:ring-accent/50">
          <ChevronLeft className="size-4 text-ink-3" strokeWidth={1.8} aria-hidden />
          <AppIcon size={24} />
        </Link>
        <input
          key={meta.name}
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
        <span role="status" className={cn("flex items-center gap-1.5 text-[11.5px] max-md:hidden", status === "offline" ? "text-danger" : "text-ink-3")}>
          <StatusIcon className={cn("size-3.5", status === "saving" && "animate-spin")} strokeWidth={1.8} aria-hidden />
          {status === "saved" ? "Enregistré" : status === "saving" ? "Enregistrement" : "Hors ligne, nouvel essai en cours"}
        </span>

        <div className="flex-1" />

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
        <Button variant="primary" onClick={() => navigator.clipboard?.writeText(location.href).then(() => toast("Lien copié. Toute personne connectée à DevSign peut ouvrir ce fichier."))}>
          <Share2 className="size-4" strokeWidth={1.8} aria-hidden />
          <span className="max-sm:hidden">Partager</span>
        </Button>
      </header>

      <div className="flex min-h-0 flex-1">
        <LeftPanel nodes={nodes} sel={sel} setSel={setSel} patch={patch} onInsert={insert} />
        <div className="relative flex min-w-0 flex-1">
          <Canvas rootRef={canvas} nodes={nodes} sel={sel} setSel={setSel} tool={tool} setTool={setTool} view={view} setView={setView} setNodes={setNodes} snapshot={snapshot} onDropFiles={addImages} />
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
            <span aria-hidden className="mx-0.5 my-1.5 w-px bg-line-strong" />
            <button type="button" onClick={() => picker.current?.click()} aria-label="Ajouter une image" title="Ajouter une image (ou glisse-la, ou colle-la)" className="press flex size-9 items-center justify-center rounded-lg text-ink-2 outline-none hover:bg-ink/5 hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/50">
              <ImagePlus className="size-4" strokeWidth={1.8} aria-hidden />
            </button>
            <input
              ref={picker}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              multiple
              className="sr-only"
              tabIndex={-1}
              onChange={(e) => {
                void addImages([...(e.target.files ?? [])], viewCenter());
                e.target.value = "";
              }}
            />
          </div>
        </div>
        <Inspector meta={meta} setMeta={setMeta} nodes={nodes} sel={sel} patch={patch} onExport={exportAs} onAlign={align} onReorder={reorder} />
      </div>
    </div>
  );
}
