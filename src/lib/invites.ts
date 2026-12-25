import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { query, queryOne } from "./db";

// Invite links. A manager makes a link for a role (and optionally a name); whoever opens it
// picks their own name, number and PIN, and gets that role. A link works once and for
// INVITE_DAYS days. The database keeps only a SHA-256 of the token.

export const INVITE_DAYS = 7;

export type Invite = {
  id: string;
  role: "manager" | "worker";
  name: string | null;
  job_title: string;
  about: string;
  created_at: Date;
  expires_at: Date;
};

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

export async function createInvite(
  { role, name, jobTitle, about }: { role: "manager" | "worker"; name: string | null; jobTitle: string; about: string },
  createdBy: string,
) {
  const token = randomBytes(24).toString("base64url");
  await query(
    `INSERT INTO invites (token_hash, role, name, created_by, job_title, about, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6, now() + make_interval(days => $7))`,
    [hash(token), role, name, createdBy, jobTitle, about, INVITE_DAYS],
  );
  return token;
}

/** The invite behind a token, if it is still open (not used, not expired). */
export async function openInvite(token: string): Promise<Invite | null> {
  if (!/^[\w-]{20,64}$/.test(token)) return null;
  return queryOne<Invite>(
    `SELECT id, role, name, job_title, about, created_at, expires_at FROM invites
      WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now()`,
    [hash(token)],
  );
}

export async function pendingInvites(): Promise<Invite[]> {
  return query<Invite>(
    `SELECT id, role, name, job_title, about, created_at, expires_at FROM invites
      WHERE used_at IS NULL AND expires_at > now() ORDER BY created_at DESC`,
  );
}

export async function cancelInvite(id: string) {
  await query("DELETE FROM invites WHERE id = $1 AND used_at IS NULL", [id]);
}

export const inviteToken = { hash };
