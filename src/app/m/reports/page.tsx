import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DownloadPdf } from "@/components/DownloadPdf";
import { ParamSelect } from "@/components/ParamSelect";
import { Alert, Badge, buttonClass, Card, Empty, inputClass, PageTitle, StatusBadge } from "@/components/ui";
import { ViewTabs } from "@/components/ViewTabs";
import { requireManager } from "@/lib/auth";
import { plural } from "@/lib/presets";
import { loadReport, REPORT_MAX_JOBS, type ReportRow } from "@/lib/report";
import {
  askReport,
  changePeriod,
  dayLabel,
  periodLabel,
  readReportQuery,
  reportSearch,
  shiftReport,
  SHOWS,
  type ReportQuery,
} from "@/lib/report-query";
import { getSettings } from "@/lib/settings";
import { dayKey, formatDuration, formatTime } from "@/lib/time";
import { listUsers } from "@/lib/users";

export const metadata: Metadata = { title: "Reports" };

const PERIODS = [
  { key: "day", label: "Day" },
  { key: "week", label: "Week" },
  { key: "month", label: "Month" },
  { key: "dates", label: "Dates" },
] as const;

export default async function ReportsPage(props: PageProps<"/m/reports">) {
  await requireManager();
  const [params, { timezone: tz, member }, users] = await Promise.all([props.searchParams, getSettings(), listUsers()]);
  const today = dayKey(new Date(), tz);
  const current = readReportQuery(params, today);
  if (typeof params.ask === "string") redirect(link(params.ask.trim() ? askReport(params.ask, users, today, current) : current));
  const report = await loadReport(current, tz);
  const person = users.find((u) => u.id === current.worker);
  const examples = [person?.name ?? users.find((u) => u.active && u.role === "worker")?.name, "late", "yesterday"].filter(Boolean);

  return (
    <div className="space-y-5">
      <PageTitle title="Reports" subtitle="Every job done in a day, a week or a month, ready to download." />

      <form action="/m/reports" className="flex gap-2">
        {/* Without a day in the question, the days on screen stay. */}
        <input type="hidden" name="period" value={current.period} />
        <input type="hidden" name="from" value={current.from} />
        <input type="hidden" name="to" value={current.to} />
        <input
          name="ask"
          type="search"
          aria-label="Ask for a report"
          placeholder={`${examples[0] ?? "AC service"} last week`}
          autoComplete="off"
          maxLength={200}
          className={inputClass}
        />
        <button className={buttonClass("primary", "md", "h-auto")}>Show</button>
      </form>
      <p className="-mt-3 text-xs text-slate-500">
        Type a name, a place, a customer or a date. For example: “late last month”, “mega mall December”, “1 to 15 Dec”.
      </p>

      <Card className="space-y-4">
        <ViewTabs current={current.period} tabs={PERIODS.map((p) => ({ ...p, href: link(changePeriod(current, p.key, today)) }))} />
        <div className="flex items-center justify-between gap-2">
          <Step href={link(shiftReport(current, -1))} label="Earlier" d="M12.5 4.5 7 10l5.5 5.5" />
          <h2 className="text-center text-lg font-bold">{periodLabel(current)}</h2>
          <Step href={link(shiftReport(current, 1))} label="Later" d="M7.5 4.5 13 10l-5.5 5.5" off={current.to >= today} />
        </div>
        {current.period === "dates" && (
          <form action="/m/reports" className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_1fr_auto]" key={`${current.from}${current.to}`}>
            {[...new URLSearchParams(reportSearch(current))]
              .filter(([k]) => k !== "from" && k !== "to")
              .map(([k, v]) => (
                <input key={k} type="hidden" name={k} value={v} />
              ))}
            <input type="date" name="from" aria-label="From" required defaultValue={current.from} className={`${inputClass} py-2 text-sm`} />
            <input type="date" name="to" aria-label="To" required defaultValue={current.to} className={`${inputClass} py-2 text-sm`} />
            <button className={buttonClass("secondary", "md", "col-span-2 sm:col-span-1")}>Show these dates</button>
          </form>
        )}
        <Suspense>
          <div className="grid grid-cols-2 gap-2">
            <ParamSelect
              name="worker"
              label={member}
              value={person?.id ?? ""}
              options={[{ value: "", label: `All ${plural(member).toLowerCase()}` }, ...users.map((u) => ({ value: u.id, label: u.name }))]}
            />
            <ParamSelect name="show" label="Which jobs" value={current.show} options={Object.entries(SHOWS).map(([value, label]) => ({ value, label }))} />
          </div>
        </Suspense>
        {current.q && (
          <p className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
            Only jobs with{" "}
            <Link
              href={link({ ...current, q: "" })}
              aria-label={`Remove “${current.q}”`}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-100 px-3 py-1 font-semibold text-brand-900 transition active:scale-95"
            >
              “{current.q}”
              <svg viewBox="0 0 12 12" className="h-3 w-3" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
                <path d="m2 2 8 8M10 2l-8 8" />
              </svg>
            </Link>
          </p>
        )}
      </Card>

      <Card className="space-y-4">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-4">
          <Total label={report.done === 1 ? "Job done" : "Jobs done"} value={String(report.done)} />
          <Total label="Time on site" value={report.time ? formatDuration(report.time) : "–"} />
          <Total label={report.customers === 1 ? "Customer" : "Customers"} value={String(report.customers)} />
          <Total label={report.late === 1 ? "Late arrival" : "Late arrivals"} value={String(report.late)} red={report.late > 0} />
        </dl>
        {report.rows.length > 0 && (
          <DownloadPdf key={reportSearch(current)} search={reportSearch(current)} hasPhotos={report.rows.some((r) => r.photos.length > 0)} />
        )}
      </Card>

      {report.waiting > 0 && (
        <Alert tone="amber">
          {report.waiting === 1 ? "1 job has a photo" : `${report.waiting} jobs have photos`} waiting for your review. Their time isn&apos;t
          counted yet.{" "}
          <Link href="/m/review" className="font-semibold underline">
            Review
          </Link>
        </Alert>
      )}
      {report.truncated && <Alert tone="amber">Showing the first {REPORT_MAX_JOBS} jobs. Choose fewer days to see them all.</Alert>}

      {report.people.length > 1 && (
        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-800">By person</h2>
          <Card className="p-0">
            <table className="w-full text-sm">
              <thead className="text-xs text-slate-500">
                <tr>
                  <th className="px-4 py-2 text-left font-semibold">Name</th>
                  <th className="px-2 py-2 text-right font-semibold">Jobs</th>
                  <th className="px-2 py-2 text-right font-semibold">On site</th>
                  <th className="py-2 pr-4 pl-2 text-right font-semibold">Late</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 border-t border-slate-100">
                {report.people.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-2.5 font-semibold">
                      {p.id ? (
                        <Link href={link({ ...current, worker: p.id })} className="go text-brand-800">
                          {p.name}
                        </Link>
                      ) : (
                        p.name
                      )}
                      {p.title && <span className="block text-xs font-normal text-slate-500">{p.title}</span>}
                    </td>
                    <td className="px-2 py-2.5 text-right tabular-nums">{p.jobs}</td>
                    <td className="px-2 py-2.5 text-right whitespace-nowrap tabular-nums">{p.time ? formatDuration(p.time) : "–"}</td>
                    <td className={`py-2.5 pr-4 pl-2 text-right tabular-nums ${p.late ? "font-bold text-red-700" : ""}`}>{p.late}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </section>
      )}

      {report.rows.length === 0 ? (
        <Empty>
          {current.show === "done" ? "No jobs were finished" : "No jobs match"} in {periodLabel(current)}
          {person ? ` for ${person.name}` : ""}
          {current.q ? ` with “${current.q}”` : ""}.
        </Empty>
      ) : (
        [...Map.groupBy(report.rows, (r) => r.day)].map(([day, rows]) => (
          <section key={day} className="space-y-2">
            <h2 className="text-sm font-bold text-slate-600">{dayLabel(day, true)}</h2>
            <Card className="divide-y divide-slate-100 p-0">
              {rows.map((r) => (
                <Row key={r.job.id} row={r} tz={tz} />
              ))}
            </Card>
          </section>
        ))
      )}
    </div>
  );
}

const link = (r: ReportQuery) => `/m/reports?${reportSearch(r)}`;

function Row({ row: { job, time, late, waiting, overlaps }, tz }: { row: ReportRow; tz: string }) {
  const times = job.arrived_at ? `${formatTime(job.arrived_at, tz)}${job.left_at ? ` – ${formatTime(job.left_at, tz)}` : ""}` : null;
  return (
    <Link href={`/m/jobs/${job.id}`} className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-slate-50">
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-slate-900">{job.title}</p>
        <p className="mt-0.5 text-sm text-slate-600">{[job.worker_name ?? "Nobody", times].filter(Boolean).join(" · ")}</p>
        <p className="mt-0.5 truncate text-xs text-slate-500">{[job.customer_name, job.address].filter(Boolean).join(" · ")}</p>
        {(late || waiting || overlaps) && (
          <p className="mt-1.5 flex flex-wrap gap-1.5">
            {late && <Badge tone="red">Late</Badge>}
            {waiting && <Badge tone="amber">Needs review</Badge>}
            {overlaps && <Badge tone="amber">Overlaps another job</Badge>}
          </p>
        )}
      </div>
      <div className="shrink-0 text-right">
        {job.status === "completed" ? (
          <span className="font-bold tabular-nums">{time !== null ? formatDuration(time) : <span className="text-xs font-semibold text-slate-500">No time</span>}</span>
        ) : (
          <StatusBadge status={job.status} />
        )}
      </div>
    </Link>
  );
}

function Total({ label, value, red = false }: { label: string; value: string; red?: boolean }) {
  return (
    <div className="flex flex-col-reverse justify-end">
      <dt className="mt-1 text-xs font-semibold text-slate-500">{label}</dt>
      <dd className={`text-2xl leading-none font-bold ${red ? "text-red-700" : "text-slate-900"}`}>{value}</dd>
    </div>
  );
}

function Step({ href, label, d, off = false }: { href: string; label: string; d: string; off?: boolean }) {
  const icon = (
    <svg viewBox="0 0 20 20" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
  if (off) return <span className="h-10 w-10" />;
  return (
    <Link href={href} aria-label={label} className={buttonClass("secondary", "md", "w-10 px-0")}>
      {icon}
    </Link>
  );
}
