"use client";

import { useEffect, useRef, useState } from "react";
import { arrowHead, type Box, bounds, type DNode, FONT_CSS, inside, makeNode, type NodeType, overlaps, withChildren } from "@/lib/doc";
import { uid } from "@/lib/utils";
import { cn } from "@/lib/utils";

export type DrawTool = Exclude<NodeType, "image">;
export type Tool = "select" | "hand" | DrawTool;
export type View = { x: number; y: number; zoom: number };

const HANDLES = ["nw", "n", "ne", "e", "se", "s", "sw", "w"] as const;
type Handle = (typeof HANDLES)[number];
const HANDLE_CURSOR: Record<Handle, string> = { nw: "nwse-resize", se: "nwse-resize", ne: "nesw-resize", sw: "nesw-resize", n: "ns-resize", s: "ns-resize", e: "ew-resize", w: "ew-resize" };
const DEFAULT_SIZE: Record<DrawTool, [number, number]> = { frame: [390, 844], rect: [120, 120], ellipse: [120, 120], text: [160, 22], line: [160, 0] };

type Drag =
  | { kind: "pan"; sx: number; sy: number; vx: number; vy: number }
  | { kind: "move"; sx: number; sy: number; start: Map<string, { x: number; y: number }>; moved: boolean; clicked: string; wasSelected: boolean; box: Box; xs: number[]; ys: number[] }
  | { kind: "resize"; handle: Handle; id: string; start: Box; sx: number; sy: number; moved: boolean }
  | { kind: "create"; id: string; ox: number; oy: number }
  | { kind: "marquee"; ox: number; oy: number; frame: string | null; add: string[] };

const round = (v: number) => Math.round(v);

/** Where the layers are drawn, moved and resized. Positions are in the file's own units; `view` places them on screen. */
export function Canvas({
  rootRef,
  nodes,
  sel,
  setSel,
  tool,
  setTool,
  view,
  setView,
  setNodes,
  snapshot,
  onDropFiles,
}: {
  rootRef: React.RefObject<HTMLDivElement | null>;
  nodes: DNode[];
  sel: string[];
  setSel: (ids: string[]) => void;
  tool: Tool;
  setTool: (t: Tool) => void;
  view: View;
  setView: (v: View | ((v: View) => View)) => void;
  /** Changes the layers without a step in the history: call `snapshot` first, once per gesture. */
  setNodes: (fn: (nodes: DNode[]) => DNode[]) => void;
  snapshot: () => void;
  /** Image files dropped on the canvas, with the point of the file they were dropped at. */
  onDropFiles: (files: File[], at: { x: number; y: number }) => void;
}) {
  const drag = useRef<Drag | null>(null);
  const [marquee, setMarquee] = useState<Box | null>(null);
  const [guides, setGuides] = useState<{ x?: number; y?: number }>({});
  const [editing, setEditing] = useState<string | null>(null);
  const [space, setSpace] = useState(false);
  const state = useRef({ nodes, sel, view });
  state.current = { nodes, sel, view };

  const toWorld = (cx: number, cy: number) => {
    const r = rootRef.current!.getBoundingClientRect();
    const v = state.current.view;
    return { x: (cx - r.left - v.x) / v.zoom, y: (cy - r.top - v.y) / v.zoom };
  };

  // The wheel pans; with ⌘ or Ctrl (and a trackpad pinch) it zooms on the pointer.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) {
        const r = el.getBoundingClientRect();
        const px = e.clientX - r.left;
        const py = e.clientY - r.top;
        setView((v) => {
          const zoom = Math.min(8, Math.max(0.05, v.zoom * Math.exp(-e.deltaY * 0.01)));
          return { zoom, x: px - ((px - v.x) / v.zoom) * zoom, y: py - ((py - v.y) / v.zoom) * zoom };
        });
      } else setView((v) => ({ ...v, x: v.x - e.deltaX, y: v.y - e.deltaY }));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [rootRef, setView]);

  // Holding the space bar turns the pointer into the hand.
  useEffect(() => {
    const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
    const down = (e: KeyboardEvent) => {
      if (e.code !== "Space" || typing(e.target)) return;
      e.preventDefault();
      setSpace(true);
    };
    const up = (e: KeyboardEvent) => e.code === "Space" && setSpace(false);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  const onPointerDown = (e: React.PointerEvent) => {
    const target = e.target as HTMLElement | SVGElement;
    if (target.closest("[data-ui]")) return;
    // The canvas never takes the focus (see onMouseDown): a field being typed in is left by hand, which sends its value.
    if (document.activeElement instanceof HTMLElement && document.activeElement !== document.body) document.activeElement.blur();
    if (editing) return;
    const root = rootRef.current!;
    root.setPointerCapture(e.pointerId);
    const { nodes, sel, view } = state.current;
    const p = toWorld(e.clientX, e.clientY);

    if (tool === "hand" || space || e.button === 1) {
      drag.current = { kind: "pan", sx: e.clientX, sy: e.clientY, vx: view.x, vy: view.y };
      return;
    }
    if (e.button !== 0) return;

    if (tool !== "select") {
      snapshot();
      const node = makeNode(tool, round(p.x), round(p.y), tool === "text" ? DEFAULT_SIZE.text[0] : 0, tool === "text" ? DEFAULT_SIZE.text[1] : 0);
      setNodes((all) => [...all, node]);
      setSel([node.id]);
      if (tool === "text") {
        setTool("select");
        setEditing(node.id);
      } else drag.current = { kind: "create", id: node.id, ox: p.x, oy: p.y };
      return;
    }

    const handle = target.closest<HTMLElement>("[data-handle]")?.dataset.handle as Handle | undefined;
    if (handle && sel.length === 1) {
      const n = nodes.find((n) => n.id === sel[0]);
      if (n) drag.current = { kind: "resize", handle, id: n.id, start: { x: n.x, y: n.y, w: n.w, h: n.h }, sx: p.x, sy: p.y, moved: false };
      return;
    }

    const hit = target.closest<HTMLElement>("[data-id]");
    const node = hit && nodes.find((n) => n.id === hit.dataset.id);
    // The body of a frame that is not selected starts a selection box; its label, or the frame once selected, moves it.
    const frameBody = node?.type === "frame" && !hit?.dataset.label && !sel.includes(node.id);
    if (node && !node.locked && !frameBody) {
      const wasSelected = sel.includes(node.id);
      const ids = e.shiftKey ? (wasSelected ? sel.filter((id) => id !== node.id) : [...sel, node.id]) : wasSelected ? sel : [node.id];
      setSel(ids);
      const movingIds = withChildren(nodes, ids).filter((id) => !nodes.find((n) => n.id === id)?.locked);
      let moving = nodes.filter((n) => movingIds.includes(n.id));
      // What stays in place gives the lines the moving layers snap to: edges and centres.
      const still = nodes.filter((n) => n.visible && !movingIds.includes(n.id));
      const xs = still.flatMap((n) => [n.x, n.x + n.w / 2, n.x + n.w]);
      const ys = still.flatMap((n) => [n.y, n.y + n.h / 2, n.y + n.h]);
      let moved = false;
      if (e.altKey && moving.length) {
        // Alt + drag leaves the original in place and moves a copy.
        const copies = moving.map((n) => ({ ...n, id: uid() }));
        snapshot();
        setNodes((all) => [...all, ...copies]);
        setSel(copies.filter((_, i) => ids.includes(moving[i].id)).map((n) => n.id));
        moving = copies;
        moved = true;
      }
      drag.current = { kind: "move", sx: p.x, sy: p.y, start: new Map(moving.map((n) => [n.id, { x: n.x, y: n.y }])), moved, clicked: node.id, wasSelected: wasSelected && !e.shiftKey, box: bounds(moving), xs, ys };
      return;
    }
    drag.current = { kind: "marquee", ox: p.x, oy: p.y, frame: frameBody && node ? node.id : null, add: e.shiftKey ? sel : [] };
    if (!e.shiftKey) setSel([]);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    if (d.kind === "pan") return setView((v) => ({ ...v, x: d.vx + e.clientX - d.sx, y: d.vy + e.clientY - d.sy }));
    const p = toWorld(e.clientX, e.clientY);
    if (d.kind === "move") {
      let dx = p.x - d.sx;
      let dy = p.y - d.sy;
      const lines: { x?: number; y?: number } = {};
      if (!e.metaKey && !e.ctrlKey) {
        const reach = 6 / state.current.view.zoom;
        const snap = (targets: number[], own: number[]) => {
          let best: { delta: number; at: number } | null = null;
          for (const o of own) for (const t of targets) if (Math.abs(t - o) <= reach && (!best || Math.abs(t - o) < Math.abs(best.delta))) best = { delta: t - o, at: t };
          return best;
        };
        const sx = snap(d.xs, [d.box.x + dx, d.box.x + d.box.w / 2 + dx, d.box.x + d.box.w + dx]);
        const sy = snap(d.ys, [d.box.y + dy, d.box.y + d.box.h / 2 + dy, d.box.y + d.box.h + dy]);
        if (sx) (dx += sx.delta), (lines.x = sx.at);
        if (sy) (dy += sy.delta), (lines.y = sy.at);
      }
      dx = round(dx);
      dy = round(dy);
      if (!d.moved && !dx && !dy) return;
      if (!d.moved) snapshot();
      d.moved = true;
      setGuides(lines);
      setNodes((all) => all.map((n) => (d.start.has(n.id) ? { ...n, x: d.start.get(n.id)!.x + dx, y: d.start.get(n.id)!.y + dy } : n)));
    } else if (d.kind === "resize") {
      if (!d.moved) snapshot();
      d.moved = true;
      const dx = p.x - d.sx;
      const dy = p.y - d.sy;
      let { x, y, w, h } = d.start;
      if (d.handle.includes("e")) w = Math.max(1, d.start.w + dx);
      if (d.handle.includes("s")) h = Math.max(1, d.start.h + dy);
      if (d.handle.includes("w")) {
        w = Math.max(1, d.start.w - dx);
        x = d.start.x + d.start.w - w;
      }
      if (d.handle.includes("n")) {
        h = Math.max(1, d.start.h - dy);
        y = d.start.y + d.start.h - h;
      }
      // Shift on a corner keeps the proportions.
      if (e.shiftKey && d.handle.length === 2 && d.start.w && d.start.h) {
        const ratio = d.start.w / d.start.h;
        if (w / h > ratio) h = w / ratio;
        else w = h * ratio;
        if (d.handle.includes("w")) x = d.start.x + d.start.w - w;
        if (d.handle.includes("n")) y = d.start.y + d.start.h - h;
      }
      setNodes((all) => all.map((n) => (n.id === d.id ? { ...n, x: round(x), y: round(y), w: round(w), h: round(h) } : n)));
    } else if (d.kind === "create") {
      let ex = p.x;
      let ey = p.y;
      const line = tool === "line";
      // Shift: a square or a circle; for a line, flat, upright or at 45°.
      if (e.shiftKey) {
        const [adx, ady] = [Math.abs(ex - d.ox), Math.abs(ey - d.oy)];
        if (line && adx > ady * 2) ey = d.oy;
        else if (line && ady > adx * 2) ex = d.ox;
        else {
          const side = Math.max(adx, ady);
          ex = d.ox + Math.sign(ex - d.ox || 1) * side;
          ey = d.oy + Math.sign(ey - d.oy || 1) * side;
        }
      }
      const flip = (ex - d.ox) * (ey - d.oy) < 0;
      setNodes((all) => all.map((n) => (n.id === d.id ? { ...n, x: round(Math.min(d.ox, ex)), y: round(Math.min(d.oy, ey)), w: round(Math.abs(ex - d.ox)), h: round(Math.abs(ey - d.oy)), ...(line ? { flip } : {}) } : n)));
    } else {
      const box = { x: Math.min(d.ox, p.x), y: Math.min(d.oy, p.y), w: Math.abs(p.x - d.ox), h: Math.abs(p.y - d.oy) };
      setMarquee(box);
      const hit = state.current.nodes.filter((n) => n.visible && !n.locked && (n.type === "frame" ? inside(n, box) : overlaps(n, box))).map((n) => n.id);
      setSel([...new Set([...d.add, ...hit])]);
    }
  };

  const onPointerUp = () => {
    const d = drag.current;
    drag.current = null;
    setMarquee(null);
    setGuides({});
    if (!d) return;
    if (d.kind === "create") {
      setNodes((all) =>
        all.map((n) => {
          if (n.id !== d.id || n.type === "image" || (n.type === "line" ? Math.hypot(n.w, n.h) >= 4 : n.w >= 4 && n.h >= 4)) return n;
          const [w, h] = DEFAULT_SIZE[n.type];
          return { ...n, w, h };
        }),
      );
      setTool("select");
    }
    // A click on a frame's body, without a drag, selects the frame.
    if (d.kind === "marquee" && d.frame && !marquee) setSel([...d.add, d.frame]);
    // A click on one layer of a selection of several keeps only that one.
    if (d.kind === "move" && !d.moved && d.wasSelected && state.current.sel.length > 1) setSel([d.clicked]);
  };

  const onDoubleClick = (e: React.MouseEvent) => {
    const id = (e.target as HTMLElement).closest<HTMLElement>("[data-id]")?.dataset.id;
    const node = nodes.find((n) => n.id === id);
    if (node?.type === "text" && !node.locked) {
      setSel([node.id]);
      setEditing(node.id);
    }
  };

  const commitText = (id: string, el: HTMLTextAreaElement) => {
    setEditing(null);
    const value = el.value;
    const h = el.scrollHeight;
    setNodes((all) => (value.trim() ? all.map((n) => (n.id === id ? { ...n, text: value, h, name: n.name === "Texte" || n.name === n.text ? value.split("\n")[0].slice(0, 40) : n.name } : n)) : all.filter((n) => n.id !== id)));
    if (!value.trim()) setSel([]);
  };

  const selected = nodes.filter((n) => sel.includes(n.id) && n.visible);
  const one = selected.length === 1 ? selected[0] : null;
  const screen = (n: Box) => ({ left: view.x + n.x * view.zoom, top: view.y + n.y * view.zoom, width: n.w * view.zoom, height: n.h * view.zoom });
  const dot = 24 * view.zoom;
  const cursor = tool === "hand" || space ? "cursor-grab active:cursor-grabbing" : tool === "text" ? "cursor-text" : tool !== "select" ? "cursor-crosshair" : "cursor-default";

  return (
    <div
      ref={rootRef}
      role="application"
      aria-label="Zone de dessin"
      className={cn("relative min-w-0 flex-1 touch-none select-none overflow-hidden bg-bg-2", cursor)}
      style={dot >= 8 ? { backgroundImage: "radial-gradient(var(--line-strong) 1px, transparent 1px)", backgroundSize: `${dot}px ${dot}px`, backgroundPosition: `${view.x}px ${view.y}px` } : undefined}
      onMouseDown={(e) => !(e.target as HTMLElement).closest("[data-ui]") && e.preventDefault()}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onDoubleClick={onDoubleClick}
      onDragOver={(e) => e.dataTransfer.types.includes("Files") && e.preventDefault()}
      onDrop={(e) => {
        const files = [...e.dataTransfer.files].filter((f) => f.type.startsWith("image/"));
        if (!files.length) return;
        e.preventDefault();
        onDropFiles(files, toWorld(e.clientX, e.clientY));
      }}
    >
      {/* The drawing. Its colours are the designer's own, never the tokens of this app. */}
      <div className="absolute left-0 top-0 origin-top-left" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})` }}>
        {nodes.map((n) => {
          if (!n.visible) return null;
          const style: React.CSSProperties = {
            left: n.x,
            top: n.y,
            width: n.w,
            height: n.h,
            opacity: n.opacity / 100,
            borderRadius: n.type === "ellipse" ? "50%" : n.radius,
            pointerEvents: n.locked ? "none" : undefined,
          };
          if (n.type === "text") {
            return (
              <div key={n.id} data-id={n.id} className="absolute whitespace-pre-wrap" style={{ ...style, color: n.fill || "transparent", fontSize: n.fontSize, fontFamily: FONT_CSS[n.font ?? "sans"], fontWeight: n.weight, lineHeight: 1.3, textAlign: n.align, visibility: editing === n.id ? "hidden" : undefined }}>
                {n.text}
              </div>
            );
          }
          if (n.type === "line") {
            const [y1, y2] = n.flip ? [n.h, 0] : [0, n.h];
            const sw = n.strokeWidth || 1;
            return (
              <svg key={n.id} aria-hidden className="pointer-events-none absolute overflow-visible" style={{ left: n.x, top: n.y, width: Math.max(1, n.w), height: Math.max(1, n.h), opacity: n.opacity / 100 }}>
                <g stroke={n.stroke || "#181715"} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" fill="none">
                  <line x1={0} y1={y1} x2={n.w} y2={y2} />
                  {n.arrow && <g dangerouslySetInnerHTML={{ __html: arrowHead(0, y1, n.w, y2, sw) }} />}
                </g>
                {/* A wider, invisible stroke to grab the line with. */}
                {!n.locked && <line data-id={n.id} x1={0} y1={y1} x2={n.w} y2={y2} stroke="transparent" strokeWidth={Math.max(sw, 12 / view.zoom)} className="pointer-events-auto" />}
              </svg>
            );
          }
          if (n.type === "image") {
            // eslint-disable-next-line @next/next/no-img-element
            return <img key={n.id} data-id={n.id} src={n.src} alt="" draggable={false} className="absolute object-cover" style={style} />;
          }
          return (
            <div
              key={n.id}
              data-id={n.id}
              className="absolute"
              style={{ ...style, background: n.fill || "transparent", border: n.stroke && n.strokeWidth ? `${n.strokeWidth}px solid ${n.stroke}` : undefined, boxShadow: n.type === "frame" ? "0 0 0 1px var(--line)" : undefined }}
            />
          );
        })}
        {nodes
          .filter((n) => n.id === editing)
          .map((n) => (
            <textarea
              key={n.id}
              data-ui
              autoFocus
              rows={1}
              defaultValue={n.text}
              aria-label="Texte du calque"
              onFocus={(e) => e.target.select()}
              onBlur={(e) => commitText(n.id, e.target)}
              onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === "Escape" || (e.key === "Enter" && (e.metaKey || e.ctrlKey))) (e.target as HTMLTextAreaElement).blur();
              }}
              onInput={(e) => {
                const el = e.target as HTMLTextAreaElement;
                el.style.height = "auto";
                el.style.height = `${el.scrollHeight}px`;
              }}
              className="absolute resize-none overflow-hidden bg-transparent p-0 outline-none"
              style={{ left: n.x, top: n.y, width: n.w, minHeight: n.h, textAlign: n.align, color: n.fill, fontSize: n.fontSize, fontFamily: FONT_CSS[n.font ?? "sans"], fontWeight: n.weight, lineHeight: 1.3, opacity: n.opacity / 100 }}
            />
          ))}
      </div>

      {/* What sits on top of the drawing, at a constant size whatever the zoom. */}
      {nodes
        .filter((n) => n.type === "frame" && n.visible)
        .map((n) => {
          const s = screen(n);
          return (
            <span
              key={n.id}
              data-id={n.id}
              data-label
              className={cn("absolute -translate-y-full truncate pb-1.5 text-[11.5px]", sel.includes(n.id) ? "text-accent" : "text-ink-3 hover:text-ink", n.locked && "pointer-events-none")}
              style={{ left: s.left, top: s.top, maxWidth: Math.max(40, s.width) }}
            >
              {n.name}
            </span>
          );
        })}
      {selected.map((n) => (
        <div key={n.id} className="pointer-events-none absolute border-[1.5px] border-accent" style={screen(n)} />
      ))}
      {one && !one.locked && !editing && (
        <>
          <div className="absolute" style={{ ...screen(one), pointerEvents: "none" }}>
            {HANDLES.map((h) => (
              <span
                key={h}
                data-handle={h}
                className="pointer-events-auto absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-[3px] border-[1.5px] border-accent bg-surface"
                style={{ left: h.includes("w") ? 0 : h.includes("e") ? "100%" : "50%", top: h.includes("n") ? 0 : h.includes("s") ? "100%" : "50%", cursor: HANDLE_CURSOR[h] }}
              />
            ))}
          </div>
          <span className="tabular pointer-events-none absolute -translate-x-1/2 translate-y-2 whitespace-nowrap rounded-md bg-accent px-1.5 py-0.5 text-[11px] font-medium text-accent-ink" style={{ left: screen(one).left + screen(one).width / 2, top: screen(one).top + screen(one).height }}>
            {round(one.w)} × {round(one.h)}
          </span>
        </>
      )}
      {guides.x !== undefined && <div className="pointer-events-none absolute inset-y-0 w-px bg-accent" style={{ left: view.x + guides.x * view.zoom }} />}
      {guides.y !== undefined && <div className="pointer-events-none absolute inset-x-0 h-px bg-accent" style={{ top: view.y + guides.y * view.zoom }} />}
      {marquee && <div className="pointer-events-none absolute border border-accent bg-accent-soft" style={screen(marquee)} />}
    </div>
  );
}
