import { cleanNodes } from "@/lib/doc";
import { PRODUCTS } from "@/lib/suite";
import { deleteFile, fileRev, getFile, updateFile } from "@/server/db";
import { body, fail, withUser } from "@/server/http";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

/** The file with its layers. With ?rev=1, only its revision: the editor asks often, to see changes made elsewhere. */
export const GET = (req: Request, { params }: Ctx) =>
  withUser(req, async () => {
    const { id } = await params;
    if (new URL(req.url).searchParams.has("rev")) {
      const rev = fileRev(id);
      return rev === null ? fail(404, "Fichier introuvable.") : Response.json({ rev });
    }
    const file = getFile(id);
    return file ? Response.json({ file }) : fail(404, "Fichier introuvable.");
  });

export const PATCH = (req: Request, { params }: Ctx) =>
  withUser(req, async () => {
    const { id } = await params;
    const b = await body(req);
    const change: Parameters<typeof updateFile>[1] = {};
    if (typeof b.name === "string" && b.name.trim()) change.name = b.name.trim().slice(0, 120);
    if (PRODUCTS.some((p) => p.slug === b.product)) change.product = b.product as string;
    if (b.ticket === null || typeof b.ticket === "string") change.ticket = (b.ticket ?? "").trim().toUpperCase().slice(0, 24) || null;
    if (b.nodes !== undefined) {
      const nodes = cleanNodes(b.nodes);
      if (!nodes) return fail(400, "Les calques envoyés ne sont pas lisibles.");
      change.nodes = nodes;
      if (typeof b.baseRev === "number") change.baseRev = b.baseRev;
    }
    const file = updateFile(id, change);
    if (file === null) return fail(404, "Fichier introuvable.");
    if (file === "conflict") return fail(409, "Le fichier a changé ailleurs.");
    const { nodes: _nodes, ...meta } = file;
    return Response.json({ file: meta });
  });

export const DELETE = (req: Request, { params }: Ctx) =>
  withUser(req, async () => {
    deleteFile((await params).id);
    return Response.json({ ok: true });
  });
