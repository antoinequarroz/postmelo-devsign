import { PRODUCTS } from "@/lib/suite";
import { createFile, listFiles } from "@/server/db";
import { body, withUser } from "@/server/http";

export const dynamic = "force-dynamic";

export const GET = (req: Request) => withUser(req, () => Response.json({ files: listFiles() }));

export const POST = (req: Request) =>
  withUser(req, async (user) => {
    const b = await body(req);
    const name = typeof b.name === "string" && b.name.trim() ? b.name.trim().slice(0, 120) : "Sans titre";
    const product = PRODUCTS.some((p) => p.slug === b.product) ? (b.product as string) : "compte";
    const { nodes: _nodes, ...file } = createFile({ name, product, author: user.name, start: b.start === "example" ? "example" : "blank" });
    return Response.json({ file }, { status: 201 });
  });
