import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/server/auth";
import { signOutUrl } from "@/server/compte";
import { endSession, sessionUser } from "@/server/db";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const base = process.env.APP_URL ?? req.url;
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const idToken = token ? sessionUser(token)?.idToken : null;
  if (token) endSession(token);
  const everywhere = idToken ? await signOutUrl(idToken).catch(() => null) : null;
  const res = NextResponse.redirect(everywhere ?? new URL("/login", base), 303);
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
