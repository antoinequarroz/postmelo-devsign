import "server-only";
import { apiUser } from "./auth";
import type { User } from "./db";

export const fail = (status: number, error: string) => Response.json({ error }, { status });

/** Runs an API route for a signed-in person, and turns a thrown error into a 500 with a plain message. */
export async function withUser(req: Request, run: (user: User) => Promise<Response> | Response) {
  const user = await apiUser(req);
  if (!user) return fail(401, "Connecte-toi pour continuer.");
  try {
    return await run(user);
  } catch (e) {
    console.error(`[api] ${new URL(req.url).pathname}`, e);
    return fail(500, "Le serveur n'a pas pu faire ça. Réessaie dans un instant.");
  }
}

export async function body(req: Request): Promise<Record<string, unknown>> {
  try {
    const value = await req.json();
    return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}
