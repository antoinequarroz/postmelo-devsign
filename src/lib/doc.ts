// A DevSign file: a flat list of layers, drawn in order (the last one is on top).
// A frame owns nothing in the data: the layers drawn above it and inside its bounds move with it.

import { product } from "./suite";
import { uid } from "./utils";

export type NodeType = "frame" | "rect" | "ellipse" | "text" | "line" | "image";
export const NODE_TYPES: NodeType[] = ["frame", "rect", "ellipse", "text", "line", "image"];
export type Align = "left" | "center" | "right";
export type Font = "sans" | "serif" | "mono";

export type DNode = {
  id: string;
  type: NodeType;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Background, or the colour of the letters for a text. "" is none. */
  fill: string;
  stroke: string;
  strokeWidth: number;
  radius: number;
  /** 0 to 100. */
  opacity: number;
  visible: boolean;
  locked: boolean;
  text?: string;
  fontSize?: number;
  font?: Font;
  weight?: number;
  align?: Align;
  /** A line goes from its top-left to its bottom-right corner, or the other diagonal when `flip`. */
  flip?: boolean;
  arrow?: boolean;
  /** Address of an image: /api/assets/<id>. */
  src?: string;
  /** A TickUp ticket this layer answers, "LAM-12". */
  ticket?: string;
};

export type FileMeta = {
  id: string;
  name: string;
  /** Slug of the product of the suite this file designs. */
  product: string;
  author: string;
  updatedAt: string;
  ticket?: string;
  /** The first frame as an SVG picture, made by the server at each save. */
  thumb?: string;
  /** Goes up by one each time the layers change. */
  rev: number;
};

export const FONT_CSS: Record<Font, string> = {
  sans: "var(--font-geist-sans), system-ui, sans-serif",
  serif: "var(--font-display-serif), Georgia, serif",
  mono: "var(--font-geist-mono), ui-monospace, monospace",
};

const BASE = { stroke: "", strokeWidth: 0, radius: 0, opacity: 100, visible: true, locked: false };

export function makeNode(type: NodeType, x: number, y: number, w: number, h: number, over: Partial<DNode> = {}): DNode {
  const names: Record<NodeType, string> = { frame: "Cadre", rect: "Rectangle", ellipse: "Ellipse", text: "Texte", line: "Ligne", image: "Image" };
  const node: DNode = { ...BASE, id: uid(), type, name: names[type], x, y, w, h, fill: type === "frame" ? "#fbfaf8" : type === "text" ? "#181715" : type === "line" ? "" : "#d9d5cc" };
  if (type === "line") Object.assign(node, { stroke: "#181715", strokeWidth: 2 });
  if (type === "text") Object.assign(node, { text: "Texte", fontSize: 16, font: "sans", weight: 400 });
  return { ...node, ...over };
}

const LINE = "#dcd9d2";

/** The starting screens of a file: a desktop and a mobile home, built with the suite's tokens and the product's accent. */
export function templateNodes(productSlug: string): DNode[] {
  const p = product(productSlug);
  const accent = p.day;
  const onAccent = productSlug === "stickup" ? "#1e1602" : "#ffffff";
  const out: DNode[] = [];
  const group = (ox: number, oy: number) => {
    const rect = (name: string, x: number, y: number, w: number, h: number, fill: string, over: Partial<DNode> = {}) =>
      out.push(makeNode("rect", ox + x, oy + y, w, h, { name, fill, ...over }));
    const text = (value: string, x: number, y: number, size: number, over: Partial<DNode> = {}) =>
      out.push(makeNode("text", ox + x, oy + y, Math.max(40, Math.round(value.length * size * 0.56) + 8), Math.round(size * 1.35), { name: value, text: value, fontSize: size, ...over }));
    return { rect, text };
  };

  // Desktop
  out.push(makeNode("frame", 0, 0, 1200, 760, { name: "Bureau · Accueil", fill: "#efede8" }));
  const d = group(0, 0);
  d.rect("Barre latérale", 0, 0, 232, 760, "#e7e4dd");
  d.rect("Picto", 20, 20, 32, 32, accent, { radius: 8 });
  d.text(p.name, 62, 21, 21, { font: "serif" });
  d.rect("Item actif", 12, 80, 208, 36, "#fbfaf8", { radius: 8, stroke: LINE, strokeWidth: 1 });
  ["Accueil", "Projets", "Équipe", "Réglages"].forEach((label, i) => d.text(label, 44, 89 + i * 40, 13.5, { fill: i ? "#57544e" : "#181715", weight: i ? 400 : 500 }));
  [0, 1, 2, 3].forEach((i) => d.rect("Icône", 22, 90 + i * 40, 16, 16, i ? "#6b675f" : accent, { radius: 4, opacity: i ? 45 : 100 }));
  d.text("Bonjour Camille", 264, 24, 28, { font: "serif" });
  d.text("3 choses à voir aujourd'hui", 264, 64, 13, { fill: "#6b675f" });
  d.rect("Bouton principal", 1048, 30, 120, 36, accent, { radius: 8 });
  d.text("Nouveau", 1080, 39, 13.5, { fill: onAccent, weight: 500 });
  d.rect("Séparateur", 232, 96, 968, 1, LINE);
  [
    ["À traiter", "12"],
    ["En cours", "5"],
    ["Terminé cette semaine", "31"],
  ].forEach(([label, value], i) => {
    const x = 264 + i * 308;
    d.rect("Carte", x, 124, 288, 132, "#fbfaf8", { radius: 12, stroke: LINE, strokeWidth: 1 });
    d.text(label, x + 20, 144, 12, { fill: "#57544e", weight: 500 });
    d.text(value, x + 20, 176, 44, { font: "serif" });
  });
  d.rect("Carte activité", 264, 280, 904, 448, "#fbfaf8", { radius: 12, stroke: LINE, strokeWidth: 1 });
  d.text("Activité", 284, 300, 22, { font: "serif" });
  d.text("7 derniers jours", 284, 334, 12, { fill: "#6b675f" });
  [120, 190, 150, 260, 220, 300, 180].forEach((h, i) => d.rect("Barre", 300 + i * 124, 700 - h, 84, h, accent, { radius: 8, opacity: i === 5 ? 100 : 35 }));

  // Mobile
  out.push(makeNode("frame", 1300, 0, 390, 760, { name: "Mobile · Accueil", fill: "#efede8" }));
  const m = group(1300, 0);
  m.text("Bonjour Camille", 20, 56, 28, { font: "serif" });
  m.text("3 choses à voir aujourd'hui", 20, 96, 13, { fill: "#6b675f" });
  ["Relire la maquette", "Valider les couleurs", "Préparer la démo"].forEach((label, i) => {
    const y = 136 + i * 92;
    m.rect("Carte", 20, y, 350, 76, "#fbfaf8", { radius: 12, stroke: LINE, strokeWidth: 1 });
    m.rect("Puce", 36, y + 30, 16, 16, accent, { radius: 8, opacity: i ? 35 : 100 });
    m.text(label, 64, y + 18, 15, { weight: 500 });
    m.text(["Léa", "Marc", "Julie"][i] + " · aujourd'hui", 64, y + 42, 12, { fill: "#6b675f" });
  });
  m.rect("Bouton principal", 20, 428, 350, 44, accent, { radius: 8 });
  m.text("Nouveau", 166, 440, 14, { fill: onAccent, weight: 500 });
  m.rect("Barre d'onglets", 0, 684, 390, 76, "#e7e4dd");
  [0, 1, 2, 3].forEach((i) => m.rect("Onglet", 48 + i * 92, 706, 22, 22, i ? "#6b675f" : accent, { radius: 6, opacity: i ? 45 : 100 }));
  return out;
}

export type Box = { x: number; y: number; w: number; h: number };

export function bounds(nodes: Box[]): Box {
  if (!nodes.length) return { x: 0, y: 0, w: 0, h: 0 };
  const x = Math.min(...nodes.map((n) => n.x));
  const y = Math.min(...nodes.map((n) => n.y));
  return { x, y, w: Math.max(...nodes.map((n) => n.x + n.w)) - x, h: Math.max(...nodes.map((n) => n.y + n.h)) - y };
}

export const inside = (a: Box, b: Box) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
export const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/** The layers that travel with the given ones: what sits inside a moved frame, above it. */
export function withChildren(nodes: DNode[], ids: string[]): string[] {
  const set = new Set(ids);
  nodes.forEach((n, i) => {
    if (n.type !== "frame" || !ids.includes(n.id)) return;
    for (const c of nodes.slice(i + 1)) if (c.type !== "frame" && inside(c, n)) set.add(c.id);
  });
  return [...set];
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const SVG_FONT: Record<Font, string> = { sans: "Geist, system-ui, sans-serif", serif: "'Instrument Serif', Georgia, serif", mono: "'Geist Mono', ui-monospace, monospace" };

/** The two strokes of an arrow head at (x2, y2), for a line coming from (x1, y1). */
export function arrowHead(x1: number, y1: number, x2: number, y2: number, sw: number) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const len = Math.max(8, sw * 4);
  const p = (d: number) => `${x2 - len * Math.cos(a + d)},${y2 - len * Math.sin(a + d)}`;
  return `<polyline points="${p(0.45)} ${x2},${y2} ${p(-0.45)}"/>`;
}

/** The given layers as an SVG document, cropped to `box` (their bounds by default). */
export function toSvg(nodes: DNode[], box: Box = bounds(nodes)): string {
  const parts = nodes
    .filter((n) => n.visible && overlaps(n, box))
    .map((n) => {
      const x = n.x - box.x;
      const y = n.y - box.y;
      const paint = `fill="${n.fill ? esc(n.fill) : "none"}"${n.stroke && n.strokeWidth ? ` stroke="${esc(n.stroke)}" stroke-width="${n.strokeWidth}"` : ""}${n.opacity < 100 ? ` opacity="${n.opacity / 100}"` : ""}`;
      if (n.type === "line") {
        const [y1, y2] = n.flip ? [y + n.h, y] : [y, y + n.h];
        const sw = n.strokeWidth || 1;
        const head = n.arrow ? arrowHead(x, y1, x + n.w, y2, sw) : "";
        return `<g stroke="${esc(n.stroke || "#181715")}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" fill="none"${n.opacity < 100 ? ` opacity="${n.opacity / 100}"` : ""}><line x1="${x}" y1="${y1}" x2="${x + n.w}" y2="${y2}"/>${head}</g>`;
      }
      if (n.type === "image") {
        const r = Math.min(n.radius, n.w / 2, n.h / 2);
        const clip = `c${n.id}`;
        return `<clipPath id="${clip}"><rect x="${x}" y="${y}" width="${n.w}" height="${n.h}" rx="${r}"/></clipPath><image href="${esc(n.src ?? "")}" x="${x}" y="${y}" width="${n.w}" height="${n.h}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${clip})"${n.opacity < 100 ? ` opacity="${n.opacity / 100}"` : ""}/>`;
      }
      if (n.type === "ellipse") return `<ellipse cx="${x + n.w / 2}" cy="${y + n.h / 2}" rx="${n.w / 2}" ry="${n.h / 2}" ${paint}/>`;
      if (n.type === "text") {
        const size = n.fontSize ?? 16;
        return (n.text ?? "")
          .split("\n")
          .map((line, i) => `<text x="${n.align === "center" ? x + n.w / 2 : n.align === "right" ? x + n.w : x}"${n.align === "center" ? ' text-anchor="middle"' : n.align === "right" ? ' text-anchor="end"' : ""} y="${y + size * (1 + i * 1.3)}" font-size="${size}" font-weight="${n.weight ?? 400}" font-family="${SVG_FONT[n.font ?? "sans"]}" fill="${esc(n.fill || "#181715")}"${n.opacity < 100 ? ` opacity="${n.opacity / 100}"` : ""}>${esc(line)}</text>`)
          .join("");
      }
      return `<rect x="${x}" y="${y}" width="${n.w}" height="${n.h}"${n.radius ? ` rx="${Math.min(n.radius, n.w / 2, n.h / 2)}"` : ""} ${paint}/>`;
    });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${box.w}" height="${box.h}" viewBox="0 0 ${box.w} ${box.h}">${parts.join("")}</svg>`;
}

const textWidth = (value: string, size: number) => Math.max(24, Math.round(value.length * size * 0.56) + 8);

/** The suite's own components (the starter kit's ui.tsx), drawn as layers, ready to drop on the canvas. */
export const PRESETS: { name: string; hint: string; build: (x: number, y: number, accent: string, onAccent: string) => DNode[] }[] = [
  {
    name: "Bouton principal",
    hint: "36 px, rayon 8, accent plein",
    build: (x, y, accent, onAccent) => [
      makeNode("rect", x, y, 124, 36, { name: "Bouton principal", fill: accent, radius: 8 }),
      makeNode("text", x + 22, y + 9, textWidth("Enregistrer", 13.5), 18, { name: "Enregistrer", text: "Enregistrer", fontSize: 13.5, weight: 500, fill: onAccent }),
    ],
  },
  {
    name: "Bouton secondaire",
    hint: "36 px, surface et bord",
    build: (x, y) => [
      makeNode("rect", x, y, 96, 36, { name: "Bouton secondaire", fill: "#fbfaf8", radius: 8, stroke: "#cfccc5", strokeWidth: 1 }),
      makeNode("text", x + 20, y + 9, textWidth("Annuler", 13.5), 18, { name: "Annuler", text: "Annuler", fontSize: 13.5, weight: 500 }),
    ],
  },
  {
    name: "Champ",
    hint: "40 px, label 12 px",
    build: (x, y) => [
      makeNode("text", x, y, textWidth("Nom", 12), 16, { name: "Label", text: "Nom", fontSize: 12, weight: 500, fill: "#57544e" }),
      makeNode("rect", x, y + 22, 280, 40, { name: "Champ", fill: "#fbfaf8", radius: 8, stroke: "#cfccc5", strokeWidth: 1 }),
      makeNode("text", x + 12, y + 32, textWidth("Camille Roux", 14), 19, { name: "Valeur", text: "Camille Roux", fontSize: 14 }),
    ],
  },
  {
    name: "Carte",
    hint: "Rayon 12, marge 20",
    build: (x, y) => [
      makeNode("rect", x, y, 320, 150, { name: "Carte", fill: "#fbfaf8", radius: 12, stroke: LINE, strokeWidth: 1 }),
      makeNode("text", x + 20, y + 20, textWidth("Titre de carte", 22), 30, { name: "Titre", text: "Titre de carte", fontSize: 22, font: "serif" }),
      makeNode("text", x + 20, y + 58, 280, 36, { name: "Texte", text: "Une phrase qui dit ce que la carte contient.", fontSize: 13, fill: "#57544e" }),
    ],
  },
  {
    name: "Badge",
    hint: "Pilule 22 px",
    build: (x, y, accent) => [
      makeNode("rect", x, y, 62, 22, { name: "Badge", fill: accent, radius: 11, opacity: 14 }),
      makeNode("text", x + 9, y + 4, textWidth("En cours", 11.5), 15, { name: "En cours", text: "En cours", fontSize: 11.5, weight: 500, fill: accent }),
    ],
  },
  {
    name: "Avatar",
    hint: "32 px, rayon 8",
    build: (x, y, accent) => [
      makeNode("rect", x, y, 32, 32, { name: "Avatar", fill: accent, radius: 8, opacity: 20 }),
      makeNode("text", x + 7, y + 8, 20, 16, { name: "CR", text: "CR", fontSize: 12, weight: 600 }),
    ],
  },
];

const num = (v: unknown, fallback: number, min = -1_000_000, max = 1_000_000) => (typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback);
const color = (v: unknown, fallback: string) => (typeof v === "string" && (v === "" || /^#[0-9a-f]{3,8}$/i.test(v.trim())) ? v.trim() : fallback);
const str = (v: unknown, fallback: string, max: number) => (typeof v === "string" ? v.slice(0, max) : fallback);

/**
 * One layer out of anything received (the editor, the API, Claude): unknown fields are dropped,
 * wrong values fall back to `base` (an existing layer being changed) or to the type's defaults. Null when it has no valid type.
 */
export function cleanNode(input: unknown, base?: DNode): DNode | null {
  if (!input || typeof input !== "object") return null;
  const v = input as Record<string, unknown>;
  const type = (base?.type ?? v.type) as NodeType;
  if (!NODE_TYPES.includes(type)) return null;
  const b = base ?? makeNode(type, 0, 0, type === "text" ? 160 : 100, type === "text" ? 22 : 100);
  const node: DNode = {
    id: base?.id ?? (typeof v.id === "string" && /^[\w-]{4,40}$/.test(v.id) ? v.id : b.id),
    type,
    name: str(v.name, b.name, 120) || b.name,
    x: num(v.x, b.x),
    y: num(v.y, b.y),
    w: num(v.w, b.w, 0, 100_000),
    h: num(v.h, b.h, 0, 100_000),
    fill: color(v.fill, b.fill),
    stroke: color(v.stroke, b.stroke),
    strokeWidth: num(v.strokeWidth, b.strokeWidth, 0, 200),
    radius: num(v.radius, b.radius, 0, 10_000),
    opacity: num(v.opacity, b.opacity, 0, 100),
    visible: typeof v.visible === "boolean" ? v.visible : b.visible,
    locked: typeof v.locked === "boolean" ? v.locked : b.locked,
  };
  if (type === "text") {
    node.text = str(v.text, b.text ?? "Texte", 20_000);
    node.fontSize = num(v.fontSize, b.fontSize ?? 16, 1, 800);
    node.font = v.font === "serif" || v.font === "mono" || v.font === "sans" ? v.font : (b.font ?? "sans");
    node.weight = num(v.weight, b.weight ?? 400, 100, 900);
    node.align = v.align === "center" || v.align === "right" || v.align === "left" ? v.align : (b.align ?? "left");
  }
  if (type === "line") {
    node.flip = typeof v.flip === "boolean" ? v.flip : (b.flip ?? false);
    node.arrow = typeof v.arrow === "boolean" ? v.arrow : (b.arrow ?? false);
  }
  if (type === "image") node.src = typeof v.src === "string" && /^\/api\/assets\/[\w-]+$/.test(v.src) ? v.src : (b.src ?? "");
  const ticket = v.ticket === null ? "" : str(v.ticket, b.ticket ?? "", 24).toUpperCase();
  if (ticket) node.ticket = ticket;
  return node;
}

export function cleanNodes(input: unknown): DNode[] | null {
  if (!Array.isArray(input) || input.length > 5000) return null;
  const seen = new Set<string>();
  const out: DNode[] = [];
  for (const raw of input) {
    const n = cleanNode(raw);
    if (!n || seen.has(n.id)) continue;
    seen.add(n.id);
    out.push(n);
  }
  return out;
}
