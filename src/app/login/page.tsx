import { redirect } from "next/navigation";
import { AppIcon } from "@/components/logo";
import { primaryClass } from "@/lib/styles";
import { accountSignIn, currentUser } from "@/server/auth";
import { START_PATH } from "@/server/compte";

export const metadata = { title: "Connexion" };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  if (!accountSignIn() || (await currentUser())) redirect("/fichiers");
  const href = next && /^\/(?![/\\])/.test(next) ? `${START_PATH}?next=${encodeURIComponent(next)}` : START_PATH;
  return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      <div className="w-full max-w-[380px] rounded-2xl border border-line-strong bg-surface p-7 text-center shadow-card">
        <div className="flex justify-center">
          <AppIcon size={56} />
        </div>
        <h1 className="mt-5 font-display text-[28px] leading-none">DevSign</h1>
        <p className="mt-2 text-[13px] text-ink-3">L&apos;atelier de design de la suite PostMelo.</p>
        {error && <p className="mt-4 rounded-lg bg-danger/12 px-3 py-2 text-[13px] text-danger">{error}. Réessaie.</p>}
        <a href={href} className={`press mt-6 inline-flex h-10 w-full items-center justify-center rounded-lg text-[14px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-accent/50 ${primaryClass}`}>
          Se connecter avec mon compte PostMelo
        </a>
      </div>
    </main>
  );
}
