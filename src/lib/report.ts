import "server-only";
import { query } from "./db";
import { isCurrentVisit, isUuid, LATE_AFTER_MINUTES, overlappingVisits, photoCounts, type Job, type JobPhoto } from "./jobs";
import type { ReportQuery } from "./report-query";
import { dateKeyRange, dayKey } from "./time";

export const REPORT_MAX_JOBS = 1000;

export type ReportPhoto = Pick<JobPhoto, "job_id" | "kind" | "file_key" | "distance_m" | "review" | "created_at">;
export type ReportRow = {
  job: Job & { worker_title: string | null };
  day: string; // the day it's listed under
  arrival?: ReportPhoto;
  photos: ReportPhoto[]; // this visit's, without refused ones, in the order taken
  late: boolean;
  time: number | null; // ms on site; null when it isn't known or doesn't count (yet)
  waiting: boolean; // a check-in photo waits for the manager
  overlaps: boolean;
};
export type PersonTotal = { id: string; name: string; title: string; jobs: number; time: number; late: number };
export type Report = {
  rows: ReportRow[];
  truncated: boolean;
  people: PersonTotal[];
  done: number;
  time: number;
  customers: number;
  late: number;
  waiting: number;
};

// A done job belongs to the day it was finished; any other to the day it was planned for.
const JOB_DAY = "COALESCE(j.completed_at, j.scheduled_at, j.created_at)";
const LATE = `(j.scheduled_at IS NOT NULL AND j.status <> 'cancelled'
  AND COALESCE(j.arrived_at, now()) > j.scheduled_at + interval '${LATE_AFTER_MINUTES} minutes')`;

export async function loadReport(r: ReportQuery, tz: string): Promise<Report> {
  const params: unknown[] = [dateKeyRange(r.from, tz)![0].toISOString(), dateKeyRange(r.to, tz)![1].toISOString()];
  const where = [`${JOB_DAY} >= $1`, `${JOB_DAY} < $2`];
  if (r.show === "done") where.push("j.status = 'completed'");
  if (r.show === "open") where.push("j.status IN ('assigned', 'arrived')");
  if (r.show === "cancelled") where.push("j.status = 'cancelled'");
  if (r.show === "late") where.push(LATE);
  if (isUuid(r.worker)) {
    params.push(r.worker);
    where.push(`j.assigned_to = $${params.length}`);
  }
  for (const word of r.q.split(/\s+/).filter(Boolean)) {
    params.push(`%${word.replace(/[\\%_]/g, "\\$&")}%`);
    where.push(`concat_ws(' ', j.title, j.customer_name, j.address, j.notes, u.name, u.job_title) ILIKE $${params.length}`);
  }
  const jobs = await query<Job & { worker_title: string | null }>(
    `SELECT j.*, u.name AS worker_name, u.phone AS worker_phone, u.job_title AS worker_title
       FROM jobs j LEFT JOIN users u ON u.id = j.assigned_to
      WHERE ${where.join(" AND ")}
      ORDER BY ${JOB_DAY}, j.id LIMIT ${REPORT_MAX_JOBS + 1}`,
    params,
  );
  const truncated = jobs.length > REPORT_MAX_JOBS;
  if (truncated) jobs.pop();
  const [photos, overlaps] = jobs.length
    ? await Promise.all([
        query<ReportPhoto>(
          `SELECT job_id, kind, file_key, distance_m, review, created_at FROM job_photos
            WHERE job_id = ANY(string_to_array($1, ',')::uuid[]) ORDER BY created_at`,
          [jobs.map((j) => j.id).join(",")],
        ),
        overlappingVisits(),
      ])
    : [[], []];
  const byJob = Map.groupBy(photos, (p) => p.job_id);
  const overlapping = new Set(overlaps.map((o) => o.job_id));

  const rows = jobs.map((job): ReportRow => {
    const visit = (byJob.get(job.id) ?? []).filter((p) => isCurrentVisit(job, p));
    const checkins = visit.filter((p) => p.kind !== "work");
    const time = job.arrived_at && job.left_at && checkins.every(photoCounts) ? job.left_at.getTime() - job.arrived_at.getTime() : null;
    return {
      job,
      day: dayKey(job.completed_at ?? job.scheduled_at ?? job.created_at, tz),
      arrival: visit.findLast((p) => p.kind === "arrival"),
      photos: visit.filter((p) => p.review !== "rejected"),
      late:
        !!job.scheduled_at &&
        job.status !== "cancelled" &&
        (job.arrived_at?.getTime() ?? Date.now()) > job.scheduled_at.getTime() + LATE_AFTER_MINUTES * 60_000,
      time,
      waiting: checkins.some((p) => p.review === "pending"),
      overlaps: overlapping.has(job.id),
    };
  });

  const people = new Map<string, PersonTotal>();
  for (const { job, time, late } of rows) {
    const id = job.assigned_to ?? "";
    const p = people.get(id) ?? { id, name: job.worker_name ?? "Nobody", title: job.worker_title ?? "", jobs: 0, time: 0, late: 0 };
    p.jobs++;
    p.time += time ?? 0;
    p.late += late ? 1 : 0;
    people.set(id, p);
  }
  return {
    rows,
    truncated,
    people: [...people.values()].sort((a, b) => b.jobs - a.jobs || a.name.localeCompare(b.name)),
    done: rows.filter((x) => x.job.status === "completed").length,
    time: rows.reduce((sum, x) => sum + (x.time ?? 0), 0),
    customers: new Set(rows.map((x) => (x.job.customer_phone || x.job.customer_name.trim().toLowerCase())).filter(Boolean)).size,
    late: rows.filter((x) => x.late).length,
    waiting: rows.filter((x) => x.waiting).length,
  };
}
