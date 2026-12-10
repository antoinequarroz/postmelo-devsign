import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { settings } from "./compte";
import { sessionUser, tokenUser, type User, upsertUser } from "./db";

export const SESSION_COOKIE = "devsign_session";

/** Whether people sign in with their Compte PostMelo. Without its variables (on your own machine), DevSign opens as one local person. */
export const accountSignIn = () => settings() !== null;

const local = (): User => upsertUser({ id: "local", name: process.env.LOCAL_USER?.trim() || "Moi", email: "" });

/** The person signed in, or null. One read per request. */
export const currentUser = cache(async (): Promise<User | null> => {
  if (!accountSignIn()) return local();
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? sessionUser(token) : null;
});

export async function requireUser(next?: string) {
  const user = await currentUser();
  if (!user) redirect(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  return user;
}

/** The person behind an API call: a "dsn_…" token (Réglages → Claude), or the app's session. */
export async function apiUser(req: Request): Promise<User | null> {
  const bearer = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  return bearer ? tokenUser(bearer) : currentUser();
}

export const secureCookies = () => process.env.INSECURE_COOKIE !== "true" && process.env.NODE_ENV === "production";
