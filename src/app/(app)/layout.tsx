import Link from "next/link";
import { Suspense } from "react";
import { AppIcon } from "@/components/logo";
import { Nav } from "@/components/nav";
import { SuiteMenu } from "@/components/suite-menu";
import { Avatar } from "@/components/ui";
import { suiteApps } from "@/lib/suite";
import { accountSignIn, requireUser } from "@/server/auth";
import { LogOut } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const me = await requireUser();
  const suite = suiteApps(process.env, "devsign");
  return (
    <div className="flex min-h-dvh max-md:flex-col">
      <aside className="sticky top-0 z-20 flex shrink-0 border-line bg-bg-2/60 backdrop-blur-xl max-md:items-center max-md:gap-2 max-md:overflow-x-auto max-md:border-b max-md:px-3 max-md:py-2 md:h-dvh md:w-[232px] md:flex-col md:border-r md:px-3 md:py-5">
        <div className="flex items-center gap-2.5 md:mb-6 md:pl-1.5">
          <Link href="/fichiers" aria-label="DevSign, accueil" className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-accent/50">
            <AppIcon size={32} />
            <span className="flex min-w-0 flex-col max-md:hidden">
              <span className="font-display text-[21px] leading-none">DevSign</span>
              <span className="mt-1 text-[11.5px] leading-none text-ink-3">by PostMelo</span>
            </span>
          </Link>
          <SuiteMenu apps={suite} />
        </div>
        <Suspense>
          <Nav />
        </Suspense>
        <div className="flex items-center gap-2.5 border-t border-line px-1.5 pt-3 max-md:hidden">
          <Avatar id={me.id} name={me.name} size="md" />
          <span className="min-w-0 flex-1 truncate text-[13px]">{me.name}</span>
          {accountSignIn() && (
            <form action="/api/auth/logout" method="post">
              <button type="submit" aria-label="Se déconnecter" title="Se déconnecter" className="press flex size-8 items-center justify-center rounded-lg text-ink-3 outline-none hover:bg-ink/5 hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/50">
                <LogOut className="size-4" strokeWidth={1.8} aria-hidden />
              </button>
            </form>
          )}
        </div>
      </aside>
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
