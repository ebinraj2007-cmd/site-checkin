"use client";

import Link from "next/link";
import { useState } from "react";

// Equal tabs with a block that slides to the one tapped, at once, while its list loads.
export function ViewTabs({ tabs, current }: { tabs: { key: string; label: string; href: string }[]; current: string }) {
  const [shown, setShown] = useState({ current, picked: current });
  if (shown.current !== current) setShown({ current, picked: current });
  const at = Math.max(0, tabs.findIndex((t) => t.key === shown.picked));
  return (
    <div
      className="relative grid w-full rounded-xl border border-slate-300 bg-white p-1 sm:w-auto"
      style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-1 left-1 rounded-lg bg-brand-700 transition-transform duration-300 ease-settle"
        style={{ width: `calc((100% - 0.5rem) / ${tabs.length})`, transform: `translateX(${at * 100}%)` }}
      />
      {tabs.map((t, i) => (
        <Link
          key={t.key}
          href={t.href}
          aria-current={t.key === current ? "page" : undefined}
          onClick={() => setShown({ current, picked: t.key })}
          className={`relative rounded-lg px-3 py-1.5 text-center text-sm font-semibold transition-colors duration-300 ${
            i === at ? "text-white" : "text-slate-600 hover:text-slate-900"
          }`}
        >
          {t.label}
        </Link>
      ))}
    </div>
  );
}
