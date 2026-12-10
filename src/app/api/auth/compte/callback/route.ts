import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SESSION_COOKIE, secureCookies } from "@/server/auth";
import { finishSignIn, PENDING_COOKIE } from "@/server/compte";
import { startSession, upsertUser } from "@/server/db";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const base = process.env.APP_URL ?? req.url;
  // Behind the proxy, the request's own address is the internal one: the public one is rebuilt from APP_URL.
  const here = new URL(req.url);
  const callback = new URL(here.pathname + here.search, base).href;
  try {
    const person = await finishSignIn(callback, (await cookies()).get(PENDING_COOKIE)?.value);
    upsertUser({ id: person.id, name: person.name, email: person.email });
    const { token, maxAge } = startSession(person.id, person.idToken);
    const res = NextResponse.redirect(new URL(person.next, base));
    res.cookies.set(SESSION_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: secureCookies(), path: "/", maxAge });
    res.cookies.delete(PENDING_COOKIE);
    return res;
  } catch (e) {
    return NextResponse.redirect(new URL(`/login?error=${encodeURIComponent((e as Error).message)}`, base));
  }
}
