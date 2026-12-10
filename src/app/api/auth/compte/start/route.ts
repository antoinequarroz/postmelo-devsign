import { NextResponse } from "next/server";
import { secureCookies } from "@/server/auth";
import { PENDING_COOKIE, PENDING_MAX_AGE, startSignIn } from "@/server/compte";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { url, cookie } = await startSignIn({ next: new URL(req.url).searchParams.get("next") ?? "" });
    const res = NextResponse.redirect(url);
    res.cookies.set(PENDING_COOKIE, cookie, { httpOnly: true, sameSite: "lax", secure: secureCookies(), path: "/", maxAge: PENDING_MAX_AGE });
    return res;
  } catch (e) {
    return NextResponse.redirect(new URL(`/login?error=${encodeURIComponent((e as Error).message)}`, process.env.APP_URL ?? req.url));
  }
}
