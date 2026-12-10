import { deleteToken } from "@/server/db";
import { withUser } from "@/server/http";

export const dynamic = "force-dynamic";

export const DELETE = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  withUser(req, async (user) => {
    deleteToken(user.id, (await params).id);
    return Response.json({ ok: true });
  });
