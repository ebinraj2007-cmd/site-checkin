"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";

const TABS: { href: string; label: string; exact?: boolean; wideOnly?: boolean; icon?: ReactNode }[] = [
  { href: "/m", label: "Today", exact: true, icon: <path d="M4 11.5 12 5l8 6.5V20h-5.5v-5h-5v5H4z" /> },
  { href: "/m/jobs", label: "Jobs", icon: <path d="M8 5h8v3H8zM6 6.5H5V20h14V6.5h-1M9 12.5h6M9 16h4" /> },
  { href: "/m/reports", label: "Reports", icon: <path d="M6 3.5h8.5l4 4V20.5H6zM14 3.5V8h4.5M9.5 17v-3M12.2 17v-5.5M15 17v-2" /> },
  { href: "/m/review", label: "Review", icon: <path d="M12 3.5 5 6v5.5c0 4.3 2.9 7.6 7 9 4.1-1.4 7-4.7 7-9V6zM9 11.8l2.2 2.2L15 10" /> },
  {
    href: "/m/workers",
    label: "Team",
    icon: <path d="M9 11a3.2 3.2 0 1 0 0-6.4A3.2 3.2 0 0 0 9 11ZM3 19.5c.3-3.4 2.7-5.5 6-5.5s5.7 2.1 6 5.5M16 5.2a3 3 0 0 1 0 5.6M17.5 14.4c2 .7 3.3 2.5 3.5 5.1" />,
  },
  { href: "/m/settings", label: "Settings", wideOnly: true }, // on a phone: the icon in the header
  { href: "/w", label: "My jobs", wideOnly: true },
];

const isActive = (t: (typeof TABS)[number], pathname: string) => (t.exact ? pathname === t.href : pathname.startsWith(t.href));

function Count({ value }: { value: number }) {
  return <span className="rounded-full bg-red-600 px-1.5 py-0.5 text-xs leading-none font-bold text-white">{value}</span>;
}

// Tabs under the header on wide screens; the line slides to the open one. `reviewCount`:
// check-ins waiting for a manager's review, shown on the Review tab.
export function ManagerNav({ reviewCount = 0 }: { reviewCount?: number }) {
  const pathname = usePathname();
  const nav = useRef<HTMLElement>(null);
  const line = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const place = () => {
      const tab = nav.current?.querySelector<HTMLElement>("[aria-current=page]");
      if (!line.current) return;
      line.current.style.opacity = tab ? "1" : "0";
      if (tab) {
        line.current.style.width = `${tab.offsetWidth}px`;
        line.current.style.transform = `translateX(${tab.offsetLeft}px)`;
      }
    };
    place();
    const watch = new ResizeObserver(place); // the font arriving, or a badge, moves the tabs
    if (nav.current) for (const el of [nav.current, ...nav.current.querySelectorAll("a")]) watch.observe(el);
    return () => watch.disconnect();
  }, [pathname, reviewCount]);

  return (
    <nav ref={nav} className="relative mx-auto hidden max-w-5xl gap-1 px-3 sm:flex" aria-label="Main">
      {TABS.map((t) => {
        const active = isActive(t, pathname);
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-1.5 px-3 py-2.5 text-sm font-semibold whitespace-nowrap transition-colors ${
              active ? "text-brand-800" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            {t.label}
            {t.href === "/m/review" && reviewCount > 0 && <Count value={reviewCount} />}
          </Link>
        );
      })}
      <span
        ref={line}
        aria-hidden="true"
        className="absolute bottom-0 left-0 h-0.5 w-0 rounded-full bg-brand-700 opacity-0 transition-[transform,width] duration-300 ease-settle"
      />
    </nav>
  );
}

// The same tabs in thumb's reach on a phone. Hidden while filling in a job, which has its
// own button there.
export function ManagerTabBar({ reviewCount = 0 }: { reviewCount?: number }) {
  const pathname = usePathname();
  if (pathname === "/m/jobs/new" || pathname.endsWith("/edit")) return null;
  const tabs = TABS.filter((t) => !t.wideOnly);
  const at = tabs.findIndex((t) => isActive(t, pathname));
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white px-2 pb-[env(safe-area-inset-bottom)] sm:hidden"
    >
      <div className="relative grid grid-cols-5">
        {at >= 0 && (
          <span
            aria-hidden="true"
            className="absolute top-1.5 left-0 flex w-1/5 justify-center transition-transform duration-300 ease-settle"
            style={{ transform: `translateX(${at * 100}%)` }}
          >
            <span className="h-7 w-14 rounded-full bg-brand-100" />
          </span>
        )}
        {tabs.map((t, i) => (
          <Link
            key={t.href}
            href={t.href}
            aria-current={i === at ? "page" : undefined}
            className={`relative flex flex-col items-center gap-1 pt-2 pb-1.5 text-xs font-semibold transition-[color,scale] active:scale-95 ${
              i === at ? "text-brand-900" : "text-slate-500"
            }`}
          >
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
              {t.icon}
            </svg>
            {t.label}
            {t.href === "/m/review" && reviewCount > 0 && (
              <span className="absolute top-1 left-1/2 ml-2">
                <Count value={reviewCount} />
              </span>
            )}
          </Link>
        ))}
      </div>
    </nav>
  );
}
