import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SiteMap } from "@/components/SiteMap";
import { SmoothImage } from "@/components/SmoothImage";
import { LiveRefresh } from "@/components/LiveRefresh";
import { JobRow } from "@/components/JobRow";
import { Alert, Badge, Card, Empty, LinkButton, PageTitle } from "@/components/ui";
import { requireManager } from "@/lib/auth";
import { formatDistance } from "@/lib/geo";
import { countCompletedBetween, isLate, listJobs, recentCheckins } from "@/lib/jobs";
import { reviewCount } from "@/lib/review";
import { plural } from "@/lib/presets";
import { getSettings } from "@/lib/settings";
import { dayRange, formatDateTime, formatLongDate } from "@/lib/time";
import { listUsers } from "@/lib/users";

export const metadata: Metadata = { title: "Today" };

export default async function Dashboard() {
  const me = await requireManager();
  const { timezone, onboarded, member } = await getSettings();
  if (!onboarded) redirect("/m/welcome");
  const now = new Date();
  const [start, end] = dayRange(timezone, now);
  const [open, doneToday, checkins, users, toReview] = await Promise.all([
    listJobs({ view: "open", limit: 500 }),
    countCompletedBetween(start, end),
    recentCheckins(8),
    listUsers(),
    reviewCount(),
  ]);

  const late = open.filter((j) => isLate(j, now));
  const onSite = open.filter((j) => j.status === "arrived");
  const upcoming = open.filter((j) => j.status === "assigned" && !isLate(j, now));
  const toStartToday = upcoming.filter((j) => j.scheduled_at && j.scheduled_at < end).length;
  const workers = users.filter((u) => u.active && u.id !== me.id);
  const firstRun = open.length === 0 && checkins.length === 0;

  return (
    <div className="space-y-6">
      <LiveRefresh seconds={30} />
      <PageTitle title="Today" subtitle={formatLongDate(now, timezone)} />

      {firstRun && <GettingStarted hasWorkers={workers.length > 0} members={plural(member).toLowerCase()} />}

      {toReview > 0 && (
        <Alert tone="amber">
          <Link href="/m/review" className="font-semibold underline">
            {toReview === 1 ? "1 check-in needs" : `${toReview} check-ins need`} your review →
          </Link>{" "}
          Sent for approval, or with warning signs. They don&apos;t count until you approve them.
        </Alert>
      )}

      <DayBoard
        onSite={onSite.length}
        names={[...new Set(onSite.map((j) => j.worker_name ?? "Someone"))]}
        toStart={toStartToday}
        done={doneToday}
        late={late.length}
      />

      {late.length > 0 && (
        <Section title="Needs attention" hint="Not checked in 15 min after the start time">
          {late.map((j) => (
            <JobRow key={j.id} job={j} href={`/m/jobs/${j.id}`} tz={timezone} now={now} />
          ))}
        </Section>
      )}

      {onSite.length > 0 && (
        <Section title="On site now">
          {onSite.map((j) => (
            <JobRow key={j.id} job={j} href={`/m/jobs/${j.id}`} tz={timezone} now={now} />
          ))}
        </Section>
      )}

      <Section title="Coming up" action={<Link href="/m/jobs" className="go text-sm font-semibold text-brand-700">All jobs <span className="go-arrow"><span>→</span></span></Link>}>
        {upcoming.length ? (
          upcoming.slice(0, 10).map((j) => <JobRow key={j.id} job={j} href={`/m/jobs/${j.id}`} tz={timezone} now={now} />)
        ) : (
          <Empty>Nothing waiting to start.</Empty>
        )}
      </Section>

      <Section title="Latest check-ins">
        {checkins.length ? (
          <Card className="divide-y divide-slate-100 p-0">
            {checkins.map((c) => (
              <Link key={c.id} href={`/m/jobs/${c.job_id}`} className="flex items-center gap-3 p-3 hover:bg-slate-50">
                <SmoothImage src={`/api/files/${c.file_key}`} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">
                    {c.worker_name ?? "Someone"} {c.kind === "arrival" ? "arrived" : "left"}
                    {c.review === "pending" && (
                      <span className="ml-1.5 align-middle">
                        <Badge tone="amber">Needs review</Badge>
                      </span>
                    )}
                    {c.review === "rejected" && (
                      <span className="ml-1.5 align-middle">
                        <Badge tone="red">Rejected</Badge>
                      </span>
                    )}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {c.title}
                    {c.distance_m !== null && ` · ${formatDistance(c.distance_m)} from site`}
                  </p>
                </div>
                <span className="shrink-0 text-xs text-slate-500">{formatDateTime(c.created_at, timezone, now)}</span>
              </Link>
            ))}
          </Card>
        ) : (
          <Empty>Arrival and leaving photos will show up here.</Empty>
        )}
      </Section>
    </div>
  );
}

// The day in one look: who is on site, inside the check-in circle, then the rest.
function DayBoard({ onSite, names, toStart, done, late }: { onSite: number; names: string[]; toStart: number; done: number; late: number }) {
  const who = names.length > 3 ? `${names.slice(0, 3).join(", ")} and ${names.length - 3} more` : names.join(", ");
  return (
    <div className="relative overflow-hidden rounded-3xl bg-brand-900 text-white">
      <SiteMap className="absolute inset-y-0 right-0 h-full w-full text-brand-200 sm:w-md sm:mask-l-from-60%" />
      <div className="relative px-5 pt-5 pb-4">
        <p className="text-6xl leading-none font-extrabold tracking-tight">
          <CountUp value={onSite} />
        </p>
        <p className="mt-2 flex items-center gap-2 font-semibold">
          {onSite > 0 && <span className="live-dot h-2.5 w-2.5 rounded-full bg-amber-400" />}
          On site now
        </p>
        <p className="mt-0.5 max-w-[70%] truncate text-sm text-brand-200">{who || "Nobody is on site right now"}</p>
        {names.length > 0 && (
          <div className="mt-3 flex" aria-hidden="true">
            {names.slice(0, 6).map((name, i) => (
              <span
                key={name}
                className={`flex h-9 w-9 items-center justify-center rounded-full border-2 border-brand-900 bg-brand-100 text-xs font-bold text-brand-900 transition-transform duration-200 hover:-translate-y-1 ${i ? "-ml-2" : ""}`}
              >
                {name
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((w) => [...w][0]?.toUpperCase())
                  .join("")}
              </span>
            ))}
          </div>
        )}
      </div>
      <div className="relative grid grid-cols-3 divide-x divide-white/15 border-t border-white/15">
        <Stat label="Still to start today" value={toStart} />
        <Stat label="Done today" value={done} />
        <Stat label="Late" value={late} alert={late > 0} />
      </div>
    </div>
  );
}

function Stat({ label, value, alert = false }: { label: string; value: number; alert?: boolean }) {
  return (
    <div className={`px-4 py-3 ${alert ? "bg-red-600" : ""}`}>
      <p className="text-2xl leading-none font-bold">
        <CountUp value={value} />
      </p>
      <p className={`mt-1.5 text-xs font-semibold ${alert ? "text-white" : "text-brand-200"}`}>{label}</p>
    </div>
  );
}

function CountUp({ value }: { value: number }) {
  return (
    <>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true" className="count tabular-nums" style={{ "--n": value } as React.CSSProperties} />
    </>
  );
}

function Section({
  title,
  hint,
  action,
  children,
}: {
  title: string;
  hint?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-base font-bold text-slate-800">
          {title}
          {hint && <span className="ml-2 text-xs font-normal text-slate-500">{hint}</span>}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function GettingStarted({ hasWorkers, members }: { hasWorkers: boolean; members: string }) {
  return (
    <Card className="border-brand-200 bg-brand-50">
      <h2 className="font-bold text-brand-900">Get started in 3 steps</h2>
      <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm text-brand-900">
        <li>
          <Link href="/m/workers" className="font-semibold underline">
            Invite your {members}
          </Link>
          : send each one an invite link on WhatsApp. They make their own login. {hasWorkers && "✓"}
        </li>
        <li>They open the link on their phone, add it to the home screen and turn on job alerts.</li>
        <li>
          <Link href="/m/jobs/new" className="font-semibold underline">
            Create a job
          </Link>
          . They get a notification, and send a GPS-stamped photo when they arrive.
        </li>
      </ol>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <LinkButton href={hasWorkers ? "/m/jobs/new" : "/m/workers"}>{hasWorkers ? "Create a job" : `Invite your ${members}`}</LinkButton>
        <Link href="/help" className="text-sm font-semibold text-brand-800 underline">
          Read the guide
        </Link>
      </div>
    </Card>
  );
}
