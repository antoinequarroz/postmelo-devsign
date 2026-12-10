import { getAsset } from "@/server/db";
import { fail, withUser } from "@/server/http";

export const dynamic = "force-dynamic";

export const GET = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  withUser(req, async () => {
    const asset = getAsset((await params).id);
    if (!asset) return fail(404, "Image introuvable.");
    return new Response(Buffer.from(asset.data), {
      headers: { "Content-Type": asset.mime, "Cache-Control": "private, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'" },
    });
  });
