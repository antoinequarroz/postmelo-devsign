import { createAsset } from "@/server/db";
import { fail, withUser } from "@/server/http";

export const dynamic = "force-dynamic";

const TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
const MAX = 8 * 1024 * 1024;

/** An image dropped or pasted in a file. The body is the image itself, its type in Content-Type. */
export const POST = (req: Request) =>
  withUser(req, async () => {
    const mime = (req.headers.get("content-type") ?? "").split(";")[0].trim();
    if (!TYPES.includes(mime)) return fail(415, "Choisis une image PNG, JPEG, WebP ou GIF.");
    const data = Buffer.from(await req.arrayBuffer());
    if (!data.length || data.length > MAX) return fail(413, "Cette image dépasse 8 Mo.");
    return Response.json({ src: `/api/assets/${createAsset(mime, data)}` }, { status: 201 });
  });
