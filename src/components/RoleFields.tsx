"use client";

import { useState } from "react";
import { ABOUT_MAX, listedJobs, toggleJob, tradeFor, TRADES, withoutJobs } from "@/lib/trades";
import { Chip, Field, inputClass } from "./ui";

// What someone does, in the company's own words. A known role offers a description and the
// jobs that go with it; tapped ones are added to the description. `prefix` keeps ids apart
// when two forms are on one page.
export function RoleFields({ prefix = "", jobTitle = "", about = "" }: { prefix?: string; jobTitle?: string; about?: string }) {
  const [role, setRole] = useState(jobTitle);
  const [text, setText] = useState(about);
  const trade = tradeFor(role);
  const chosen = listedJobs(text);
  return (
    <>
      <Field label="Role" htmlFor={`${prefix}job-title`} hint="Optional. Choose one or type your own.">
        <input
          id={`${prefix}job-title`}
          name="job_title"
          list={`${prefix}job-titles`}
          maxLength={60}
          autoComplete="off"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          placeholder="ELV technician"
          className={inputClass}
        />
        <datalist id={`${prefix}job-titles`}>
          {TRADES.map((t) => (
            <option key={t.id} value={t.role} />
          ))}
        </datalist>
      </Field>
      <div className="space-y-2 sm:col-span-2">
        <Field label="Description" htmlFor={`${prefix}about`} hint="Optional. Skills, areas, working days: anything that helps you pick the right person.">
          <textarea
            id={`${prefix}about`}
            name="about"
            rows={text.length > 120 ? 5 : 3}
            maxLength={ABOUT_MAX}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Wiring and AC. Covers Sharjah and Ajman."
            className={`${inputClass} field-sizing-content`}
          />
        </Field>
        {trade && (
          <div className="appear space-y-2 rounded-xl bg-slate-50 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-slate-700">Jobs they do</p>
              {!withoutJobs(text) && (
                <button
                  type="button"
                  onClick={() => setText([trade.about, text.trim()].filter(Boolean).join("\n"))}
                  className="text-sm font-semibold text-brand-700 underline"
                >
                  Write a description for me
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {trade.jobs.map((j) => {
                const next = toggleJob(text, j.title);
                return (
                  <Chip key={j.title} on={chosen.includes(j.title)} disabled={next.length > ABOUT_MAX} onClick={() => setText(next)}>
                    {j.title}
                  </Chip>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
