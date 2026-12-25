import Link from "next/link";
import { isLate, type Job, type JobStatus } from "@/lib/job-rules";
import { formatDateTime, formatTime } from "@/lib/time";
import { StatusBadge, Tick } from "./ui";

export function jobWhen(job: Job, tz: string, now = new Date()): string {
  if (job.status === "arrived" && job.arrived_at) return `On site since ${formatTime(job.arrived_at, tz)}`;
  if (job.status === "completed" && job.completed_at) return `Done ${formatDateTime(job.completed_at, tz, now)}`;
  if (job.scheduled_at) return formatDateTime(job.scheduled_at, tz, now);
  return "No time set";
}

export function JobRow({
  job,
  href,
  tz,
  now = new Date(),
  showWorker = true,
}: {
  job: Job;
  href: string;
  tz: string;
  now?: Date;
  showWorker?: boolean;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 transition duration-150 hover:border-brand-600 active:scale-[0.985]"
    >
      <StatusMark status={job.status} late={isLate(job, now)} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-slate-900">{job.title}</p>
        <p className="mt-0.5 truncate text-sm text-slate-600">{jobWhen(job, tz, now)}</p>
        <p className="mt-0.5 truncate text-xs text-slate-500">
          {[showWorker ? (job.worker_name ?? "Unassigned") : null, job.address].filter(Boolean).join(" · ")}
        </p>
      </div>
      <StatusBadge status={job.status} late={isLate(job, now)} />
    </Link>
  );
}

// The job's state as a shape, so a list reads at a glance (and in the sun).
function StatusMark({ status, late }: { status: JobStatus; late: boolean }) {
  const base = "flex h-10 w-10 shrink-0 items-center justify-center rounded-full";
  if (status === "completed") {
    return (
      <span className={`${base} bg-emerald-600 text-white`}>
        <Tick className="h-5 w-5" />
      </span>
    );
  }
  if (status === "arrived") {
    return (
      <span className={`${base} bg-amber-100`}>
        <span className="live-dot h-3 w-3 rounded-full bg-amber-500" />
      </span>
    );
  }
  const tone = late ? "bg-red-600 text-white" : status === "cancelled" ? "bg-slate-100 text-slate-400" : "bg-brand-50 text-brand-700";
  return (
    <span className={`${base} ${tone}`}>
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {status === "cancelled" ? <path d="m7 7 10 10M17 7 7 17" /> : <path d="M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17ZM12 7.5V12l3 2" />}
      </svg>
    </span>
  );
}
