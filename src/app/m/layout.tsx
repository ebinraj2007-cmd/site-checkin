import Link from "next/link";
import { FlashProvider } from "@/components/Flash";
import { ManagerNav, ManagerTabBar } from "@/components/ManagerNav";
import { LogoutButton } from "@/components/LogoutButton";
import { LinkButton } from "@/components/ui";
import { requireManager } from "@/lib/auth";
import { reviewCount } from "@/lib/review";
import { getSettings } from "@/lib/settings";

export default async function ManagerLayout({ children }: LayoutProps<"/m">) {
  const me = await requireManager();
  const [settings, toReview] = await Promise.all([getSettings(), reviewCount()]);
  return (
    <div className="min-h-dvh pb-24 sm:pb-10">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 pt-3 pb-3 sm:pb-1">
          <Link href="/m" className="min-w-0 truncate text-base font-bold tracking-tight text-slate-900">
            {settings.companyName}
          </Link>
          <div className="ml-auto flex shrink-0 items-center gap-1.5">
            <span className="hidden text-sm text-slate-500 md:inline">{me.name}</span>
            {/* On a phone there's no room for these: Settings has them too. */}
            <div className={`items-center gap-1.5 ${settings.onboarded ? "hidden sm:flex" : "flex"}`}>
              {settings.onboarded && (
                <Link href="/help" className="px-2 text-sm font-semibold text-slate-600 hover:text-slate-900">
                  Guide
                </Link>
              )}
              <LogoutButton />
            </div>
            {settings.onboarded && (
              <Link href="/m/settings" aria-label="Settings" className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 transition active:scale-95 sm:hidden">
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden="true">
                  <path d="M4 7h9M17 7h3M4 17h3M11 17h9M15 9.2a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4ZM9 19.2a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4Z" />
                </svg>
              </Link>
            )}
            {settings.onboarded && <LinkButton href="/m/jobs/new">+ New job</LinkButton>}
          </div>
        </div>
        {settings.onboarded ? <ManagerNav reviewCount={toReview} /> : <div className="h-2" />}
      </header>
      <main className="mx-auto max-w-5xl px-4 py-5">
        <FlashProvider>{children}</FlashProvider>
      </main>
      {settings.onboarded && <ManagerTabBar reviewCount={toReview} />}
    </div>
  );
}
