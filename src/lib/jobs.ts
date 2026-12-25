import "server-only";
import { randomInt } from "node:crypto";
import { query, queryOne } from "./db";
import { distanceMeters } from "./geo";
import { isUuid, type Job, type JobPhoto, type JobSkip, type ReviewState } from "./job-rules";

export * from "./job-rules";

const JOB_SELECT = `
  SELECT j.*, u.name AS worker_name, u.phone AS worker_phone
    FROM jobs j LEFT JOIN users u ON u.id = j.assigned_to`;

export async function getJob(id: string): Promise<Job | null> {
  if (!isUuid(id)) return null;
  return queryOne<Job>(`${JOB_SELECT} WHERE j.id = $1`, [id]);
}

export async function getJobPhotos(jobId: string): Promise<JobPhoto[]> {
  return query<JobPhoto>(
    `SELECT p.*, u.name AS user_name, r.name AS reviewer_name
       FROM job_photos p LEFT JOIN users u ON u.id = p.user_id LEFT JOIN users r ON r.id = p.reviewed_by
      WHERE p.job_id = $1 ORDER BY p.created_at`,
    [jobId],
  );
}

// Customer steps skipped on this job, oldest first (a visit's are the ones made since its
// arrival photo, like its photos).
export async function getJobSkips(jobId: string): Promise<JobSkip[]> {
  return query<JobSkip>(
    `SELECT s.*, u.name AS user_name, r.name AS reviewer_name
       FROM job_skips s LEFT JOIN users u ON u.id = s.user_id LEFT JOIN users r ON r.id = s.reviewed_by
      WHERE s.job_id = $1 ORDER BY s.created_at`,
    [jobId],
  );
}

// The code the customer gives the worker at the site (see customerCodeMessage).
export const newCustomerCode = () => String(randomInt(0, 10_000)).padStart(4, "0");

// SET clause that starts a new visit (a reopened job, or an arrival photo the manager
// rejected): a new arrival photo is needed, and a new customer code (`codeParam` is the
// query parameter holding one from newCustomerCode), so a code given on an earlier visit
// proves nothing. Photos and skips stay on record.
export function newVisit(codeParam: string): string {
  return `arrived_at = NULL, left_at = NULL, completed_at = NULL, code_confirmed_at = NULL, code_attempts = 0,
    customer_code = CASE WHEN require_customer_code THEN ${codeParam}::text ELSE customer_code END`;
}

export type JobFilter = {
  view?: "open" | "done" | "cancelled" | "all";
  workerId?: string;
  from?: Date;
  to?: Date;
  limit?: number;
};

export async function listJobs(filter: JobFilter = {}): Promise<Job[]> {
  const where: string[] = [];
  const params: unknown[] = [];
  const add = (sql: string, value: unknown) => {
    params.push(value);
    where.push(sql.replace("?", `$${params.length}`));
  };
  const view = filter.view ?? "open";
  if (view === "open") where.push("j.status IN ('assigned', 'arrived')");
  if (view === "done") where.push("j.status = 'completed'");
  if (view === "cancelled") where.push("j.status = 'cancelled'");
  if (filter.workerId && isUuid(filter.workerId)) add("j.assigned_to = ?", filter.workerId);
  if (filter.from) add("COALESCE(j.scheduled_at, j.created_at) >= ?", filter.from.toISOString());
  if (filter.to) add("COALESCE(j.scheduled_at, j.created_at) < ?", filter.to.toISOString());
  const order =
    view === "open"
      ? "j.scheduled_at ASC NULLS LAST, j.created_at ASC"
      : view === "done"
        ? "j.completed_at DESC"
        : "COALESCE(j.scheduled_at, j.created_at) DESC";
  params.push(filter.limit ?? 200);
  return query<Job>(
    `${JOB_SELECT} ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
     ORDER BY ${order} LIMIT $${params.length}`,
    params,
  );
}

// A worker sees open jobs plus the ones they finished in the last week.
export async function jobsForWorker(userId: string): Promise<Job[]> {
  return query<Job>(
    `${JOB_SELECT}
      WHERE j.assigned_to = $1
        AND (j.status IN ('assigned', 'arrived')
             OR (j.status = 'completed' AND j.completed_at > now() - interval '7 days'))
      ORDER BY (j.status = 'completed'), CASE WHEN j.status = 'completed' THEN j.completed_at END DESC, j.scheduled_at ASC NULLS LAST, j.created_at ASC`,
    [userId],
  );
}

export type Checkin = {
  id: string;
  kind: "arrival" | "leave";
  created_at: Date;
  distance_m: number | null;
  file_key: string;
  review: ReviewState;
  job_id: string;
  title: string;
  worker_name: string | null;
};

export async function recentCheckins(limit = 8): Promise<Checkin[]> {
  return query<Checkin>(
    `SELECT p.id, p.kind, p.created_at, p.distance_m, p.file_key, p.review, j.id AS job_id, j.title,
            u.name AS worker_name
       FROM job_photos p
       JOIN jobs j ON j.id = p.job_id
       LEFT JOIN users u ON u.id = p.user_id
      WHERE p.kind IN ('arrival', 'leave')
      ORDER BY p.created_at DESC
      LIMIT $1`,
    [limit],
  );
}

export async function countCompletedBetween(from: Date, to: Date): Promise<number> {
  const row = await queryOne<{ n: number }>(
    "SELECT count(*)::int AS n FROM jobs WHERE completed_at >= $1 AND completed_at < $2",
    [from.toISOString(), to.toISOString()],
  );
  return row?.n ?? 0;
}

// Check-ins this far apart can't be the same person at the same time.
const OVERLAP_DISTANCE_M = 500;

export type Overlap = { job_id: string; other_id: string; other_title: string; distance_m: number };

// Visits of the same worker that overlap in time at sites more than 500 m apart: the
// worker can't have been at both, so the hours must not be counted twice. A visit runs
// from the arrival photo to the leaving photo, or until now while the worker is on site.
// Without a leaving photo only the arrival moment is known, so that is the whole visit.
export async function overlappingVisits(jobId?: string): Promise<Overlap[]> {
  if (jobId !== undefined && !isUuid(jobId)) return [];
  const rows = await query<{
    job_id: string;
    other_id: string;
    other_title: string;
    a_lat: number;
    a_lng: number;
    b_lat: number;
    b_lng: number;
  }>(
    `WITH v AS (
       SELECT id, title, assigned_to, site_lat, site_lng, arrived_at AS starts,
              COALESCE(left_at, CASE WHEN status = 'arrived' THEN now() END, arrived_at) AS ends
         FROM jobs WHERE arrived_at IS NOT NULL AND assigned_to IS NOT NULL
     )
     SELECT a.id AS job_id, b.id AS other_id, b.title AS other_title,
            a.site_lat AS a_lat, a.site_lng AS a_lng, b.site_lat AS b_lat, b.site_lng AS b_lng
       FROM v a JOIN v b ON b.assigned_to = a.assigned_to AND b.id <> a.id
        AND b.starts <= a.ends AND a.starts <= b.ends
      ${jobId ? "WHERE a.id = $1" : ""}
      ORDER BY b.starts`,
    jobId ? [jobId] : [],
  );
  return rows
    .map((r) => ({
      job_id: r.job_id,
      other_id: r.other_id,
      other_title: r.other_title,
      distance_m: distanceMeters({ lat: r.a_lat, lng: r.a_lng }, { lat: r.b_lat, lng: r.b_lng }),
    }))
    .filter((o) => o.distance_m > OVERLAP_DISTANCE_M);
}

// Where the map starts when creating a job: the most recent job's site.
export async function lastJobSite(): Promise<{ lat: number; lng: number } | null> {
  const row = await queryOne<{ site_lat: number; site_lng: number }>(
    "SELECT site_lat, site_lng FROM jobs ORDER BY created_at DESC LIMIT 1",
  );
  return row ? { lat: row.site_lat, lng: row.site_lng } : null;
}
