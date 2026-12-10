import { createToken, listTokens } from "@/server/db";
import { body, withUser } from "@/server/http";

export const dynamic = "force-dynamic";

export const GET = (req: Request) => withUser(req, (user) => Response.json({ tokens: listTokens(user.id) }));

export const POST = (req: Request) =>
  withUser(req, async (user) => {
    const b = await body(req);
    const name = typeof b.name === "string" && b.name.trim() ? b.name.trim().slice(0, 60) : "Claude";
    return Response.json({ token: createToken(user.id, name) }, { status: 201 });
  });
