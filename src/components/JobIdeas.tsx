"use client";

import { useState } from "react";
import { listedJobs, tradeById, TRADES, type Trade, type TradeJob } from "@/lib/trades";
import { Chip } from "./ui";

const FIRST = 6;

// Usual jobs to tap instead of typing. Follows the chosen person's trade (their own listed
// jobs first), then the company's; another kind of work can be picked from the list.
export function JobIdeas({ trade, about, current, onPick }: { trade?: Trade; about: string; current: string; onPick: (job: TradeJob) => void }) {
  const [picked, setPicked] = useState<{ id: string; from?: string } | null>(null); // for this person only
  const [all, setAll] = useState(false);
  const shown = picked && picked.from === trade?.id ? tradeById(picked.id) : trade;
  const own = listedJobs(about);
  const jobs = shown ? [...shown.jobs].sort((a, b) => Number(own.includes(b.title)) - Number(own.includes(a.title))) : [];
  const few = all ? jobs : jobs.slice(0, Math.max(FIRST, jobs.filter((j) => own.includes(j.title)).length));
  return (
    <div className="space-y-2 rounded-xl bg-slate-50 p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="shrink-0 text-sm font-semibold text-slate-700">Usual jobs</p>
        <select
          aria-label="Kind of work"
          value={shown?.id ?? ""}
          onChange={(e) => {
            setPicked({ id: e.target.value, from: trade?.id });
            setAll(false);
          }}
          className="min-w-0 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm font-semibold text-slate-700"
        >
          {!shown && <option value="">Choose the kind of work</option>}
          {TRADES.map((t) => (
            <option key={t.id} value={t.id}>
              {t.kind}
            </option>
          ))}
        </select>
      </div>
      {jobs.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {few.map((j) => (
            <Chip key={j.title} on={current === j.title} onClick={() => onPick(j)}>
              {j.title}
            </Chip>
          ))}
          {few.length < jobs.length && (
            <button type="button" onClick={() => setAll(true)} className="px-2 py-1.5 text-sm font-semibold text-brand-700 underline">
              {jobs.length - few.length} more
            </button>
          )}
        </div>
      )}
    </div>
  );
}
