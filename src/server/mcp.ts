import "server-only";
/**
 * DevSign's MCP server: Claude (or another assistant) reads the files and draws in them,
 * as the person the token belongs to. What it writes shows up in the open editors within seconds.
 */
import { cleanNode, type DNode, toSvg, withChildren } from "@/lib/doc";
import { PRODUCTS, TOKENS } from "@/lib/suite";
import { createFile, getFile, listFiles, updateFile, type User } from "./db";

export class ToolError extends Error {}

type Args = Record<string, unknown>;

export interface Tool {
  name: string;
  title: string;
  description: string;
  inputSchema: Record<string, unknown>;
  readOnly: boolean;
  destructive?: boolean;
  run(user: User, args: Args): unknown;
}

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const fileUrl = (id: string) => `${(process.env.APP_URL ?? "").replace(/\/+$/, "")}/f/${id}`;

function file(args: Args) {
  const id = str(args.file_id);
  const f = id ? getFile(id) : null;
  if (!f) throw new ToolError(`Fichier inconnu : ${id || "(vide)"}. Utilise list_files.`);
  return f;
}

const brief = ({ thumb: _thumb, ...f }: ReturnType<typeof listFiles>[number]) => ({ ...f, url: fileUrl(f.id) });

const layerProps = {
  type: { type: "string", enum: ["frame", "rect", "ellipse", "text", "line", "image"], description: "frame = un écran ou une zone ; les calques posés dans ses limites, après lui, bougent avec lui." },
  name: { type: "string" },
  x: { type: "number" },
  y: { type: "number" },
  w: { type: "number", description: "Largeur." },
  h: { type: "number", description: "Hauteur. Pour un texte : environ 1,3 × fontSize par ligne." },
  fill: { type: "string", description: "Couleur de fond en #rrggbb, ou couleur des lettres pour un texte. \"\" pour aucun." },
  stroke: { type: "string", description: "Couleur du contour en #rrggbb, \"\" pour aucun. Pour une ligne : sa couleur." },
  strokeWidth: { type: "number" },
  radius: { type: "number", description: "Rayon des coins (frame, rect, image)." },
  opacity: { type: "number", description: "0 à 100." },
  visible: { type: "boolean" },
  locked: { type: "boolean" },
  text: { type: "string" },
  fontSize: { type: "number" },
  font: { type: "string", enum: ["sans", "serif", "mono"], description: "sans = Geist, serif = Instrument Serif (titres), mono = Geist Mono." },
  weight: { type: "number", description: "400, 500 ou 600." },
  align: { type: "string", enum: ["left", "center", "right"] },
  flip: { type: "boolean", description: "Ligne : de bas-gauche à haut-droite au lieu de haut-gauche à bas-droite." },
  arrow: { type: "boolean", description: "Ligne : pointe de flèche à l'arrivée." },
  ticket: { type: "string", description: "Référence d'un ticket TickUp, par exemple LAM-42." },
};

export const TOOLS: Tool[] = [
  {
    name: "get_design_system",
    title: "Design system PostMelo",
    description: "Les jetons de la suite (fonds, encres, états), l'accent de chaque produit en clair et en sombre, et les mesures de la charte. À lire avant de dessiner.",
    inputSchema: { type: "object", properties: {} },
    readOnly: true,
    run: () => ({
      tokens_day: TOKENS,
      products: PRODUCTS.map((p) => ({ slug: p.slug, name: p.name, role: p.role, accent_day: p.day, accent_night: p.night })),
      rules: {
        fonts: "Instrument Serif (serif) pour les titres, jamais sous 20 px ni en gras. Geist (sans) pour le reste : interface 13 à 14 px, labels 12 px, légendes 11,5 px. Geist Mono (mono) pour le code.",
        radius: "6 badges, 8 boutons et champs, 12 cartes, 16 modales.",
        heights: "bouton 36, petit bouton 28, champ 40, item de navigation 36.",
        layout: "barre latérale 232 px sur fond bg-2 ; titre de page serif 28 px ; grille de 4 px ; 20 px dans une carte, 24 dans une modale.",
        color: "un seul bouton plein (accent) par écran ; hiérarchie du texte ink, ink-2, ink-3 ; bord de carte #dcd9d2.",
        frames: "iPhone 390 × 844, iPad 820 × 1180, bureau 1440 × 900.",
      },
    }),
  },
  {
    name: "list_files",
    title: "Fichiers",
    description: "Les fichiers DevSign, le plus récent d'abord, avec leur produit, leur ticket et leur lien.",
    inputSchema: { type: "object", properties: {} },
    readOnly: true,
    run: () => ({ files: listFiles().map(brief) }),
  },
  {
    name: "get_file",
    title: "Lire un fichier",
    description: "Un fichier et ses calques, dans l'ordre de dessin (le dernier est au-dessus). Positions absolues dans le fichier.",
    inputSchema: { type: "object", properties: { file_id: { type: "string" } }, required: ["file_id"] },
    readOnly: true,
    run: (_user, args) => {
      const { nodes, thumb: _thumb, ...meta } = file(args);
      return { file: { ...meta, url: fileUrl(meta.id) }, layers: nodes };
    },
  },
  {
    name: "export_svg",
    title: "Exporter en SVG",
    description: "Un cadre (ou tout le fichier) en SVG, pour le voir ou le réutiliser.",
    inputSchema: { type: "object", properties: { file_id: { type: "string" }, frame_id: { type: "string", description: "Id d'un cadre ; sans lui, tout le fichier." } }, required: ["file_id"] },
    readOnly: true,
    run: (_user, args) => {
      const f = file(args);
      const frame = f.nodes.find((n) => n.id === str(args.frame_id));
      if (str(args.frame_id) && !frame) throw new ToolError("Cadre inconnu dans ce fichier.");
      return { svg: frame ? toSvg(f.nodes.filter((n) => withChildren(f.nodes, [frame.id]).includes(n.id)), frame) : toSvg(f.nodes) };
    },
  },
  {
    name: "create_file",
    title: "Créer un fichier",
    description: "Crée un fichier vide pour un produit de la suite. Ajoute ensuite ses calques avec add_layers.",
    inputSchema: { type: "object", properties: { name: { type: "string" }, product: { type: "string", description: "Slug du produit (voir get_design_system), par exemple lamio." } }, required: ["name"] },
    readOnly: false,
    run: (user, args) => {
      const product = PRODUCTS.some((p) => p.slug === str(args.product)) ? str(args.product) : "compte";
      const { nodes: _nodes, thumb: _thumb, ...meta } = createFile({ name: str(args.name).slice(0, 120) || "Sans titre", product, author: user.name });
      return { file: { ...meta, url: fileUrl(meta.id) } };
    },
  },
  {
    name: "add_layers",
    title: "Ajouter des calques",
    description: "Ajoute des calques au-dessus des autres, dans l'ordre donné (pose le cadre avant son contenu). Avec frame_id, x et y sont comptés depuis le coin haut-gauche de ce cadre. Rend les ids créés.",
    inputSchema: {
      type: "object",
      properties: {
        file_id: { type: "string" },
        frame_id: { type: "string", description: "Cadre existant qui sert d'origine aux positions." },
        layers: { type: "array", minItems: 1, maxItems: 500, items: { type: "object", properties: layerProps, required: ["type", "x", "y", "w", "h"] } },
      },
      required: ["file_id", "layers"],
    },
    readOnly: false,
    run: (_user, args) => {
      const f = file(args);
      const frame = f.nodes.find((n) => n.id === str(args.frame_id) && n.type === "frame");
      if (str(args.frame_id) && !frame) throw new ToolError("Cadre inconnu dans ce fichier.");
      if (!Array.isArray(args.layers) || !args.layers.length) throw new ToolError("Donne au moins un calque dans layers.");
      const added: DNode[] = [];
      for (const raw of args.layers.slice(0, 500)) {
        const n = cleanNode({ ...(raw as object), id: undefined });
        if (!n) throw new ToolError(`Calque illisible : ${JSON.stringify(raw).slice(0, 120)}`);
        if (frame) Object.assign(n, { x: n.x + frame.x, y: n.y + frame.y });
        added.push(n);
      }
      if (f.nodes.length + added.length > 5000) throw new ToolError("Ce fichier a trop de calques (5000 au plus).");
      updateFile(f.id, { nodes: [...f.nodes, ...added] });
      return { added: added.map((n) => ({ id: n.id, type: n.type, name: n.name })), url: fileUrl(f.id) };
    },
  },
  {
    name: "update_layers",
    title: "Modifier des calques",
    description: "Change des propriétés de calques existants : donne l'id et seulement ce qui change. Positions absolues.",
    inputSchema: {
      type: "object",
      properties: {
        file_id: { type: "string" },
        layers: { type: "array", minItems: 1, maxItems: 500, items: { type: "object", properties: { id: { type: "string" }, ...layerProps }, required: ["id"] } },
      },
      required: ["file_id", "layers"],
    },
    readOnly: false,
    run: (_user, args) => {
      const f = file(args);
      if (!Array.isArray(args.layers)) throw new ToolError("Donne les calques à modifier dans layers.");
      const changes = new Map((args.layers as Args[]).map((l) => [str(l.id), l]));
      const missing = [...changes.keys()].filter((id) => !f.nodes.some((n) => n.id === id));
      if (missing.length) throw new ToolError(`Calques inconnus : ${missing.join(", ")}. Relis le fichier avec get_file.`);
      updateFile(f.id, { nodes: f.nodes.map((n) => (changes.has(n.id) ? (cleanNode(changes.get(n.id), n) ?? n) : n)) });
      return { updated: changes.size, url: fileUrl(f.id) };
    },
  },
  {
    name: "delete_layers",
    title: "Supprimer des calques",
    description: "Supprime des calques par id. Supprimer un cadre supprime aussi ce qu'il contient.",
    inputSchema: { type: "object", properties: { file_id: { type: "string" }, ids: { type: "array", items: { type: "string" }, minItems: 1 } }, required: ["file_id", "ids"] },
    readOnly: false,
    destructive: true,
    run: (_user, args) => {
      const f = file(args);
      const ids = withChildren(f.nodes, Array.isArray(args.ids) ? args.ids.map(str) : []);
      const left = f.nodes.filter((n) => !ids.includes(n.id));
      updateFile(f.id, { nodes: left });
      return { deleted: f.nodes.length - left.length, url: fileUrl(f.id) };
    },
  },
  {
    name: "update_file",
    title: "Renommer ou relier un fichier",
    description: "Change le nom, le produit ou le ticket TickUp d'un fichier.",
    inputSchema: { type: "object", properties: { file_id: { type: "string" }, name: { type: "string" }, product: { type: "string" }, ticket: { type: "string", description: "\"\" pour retirer le ticket." } }, required: ["file_id"] },
    readOnly: false,
    run: (_user, args) => {
      const f = file(args);
      updateFile(f.id, {
        name: str(args.name).slice(0, 120) || undefined,
        product: PRODUCTS.some((p) => p.slug === str(args.product)) ? str(args.product) : undefined,
        ticket: typeof args.ticket === "string" ? str(args.ticket).toUpperCase().slice(0, 24) || null : undefined,
      });
      const { nodes: _nodes, thumb: _thumb, ...meta } = getFile(f.id)!;
      return { file: { ...meta, url: fileUrl(meta.id) } };
    },
  },
];

// No tool deletes a whole file, on purpose: only a person does that, in the app.
