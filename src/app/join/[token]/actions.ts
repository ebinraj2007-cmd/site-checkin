"use server";

import { redirect } from "next/navigation";
import { hashPin, isValidPin, startSession, trustDevice } from "@/lib/auth";
import { transaction } from "@/lib/db";
import { inviteToken } from "@/lib/invites";
import { normalizePhone } from "@/lib/phone";
import { getSettings } from "@/lib/settings";

export type JoinState = { error?: string } | null;

// Someone opened an invite link: they choose their name, number and PIN, and get the
// invite's role. The invite is claimed in the same transaction, so a link works once.
export async function joinAction(token: string, _prev: JoinState, form: FormData): Promise<JoinState> {
  const settings = await getSettings();
  const name = String(form.get("name") ?? "").trim().slice(0, 80);
  const phone = normalizePhone(String(form.get("phone") ?? ""), settings.countryCode);
  const pin = String(form.get("pin") ?? "");
  const pin2 = String(form.get("pin2") ?? "");
  if (!name) return { error: "Enter your name." };
  if (!phone) return { error: "That mobile number doesn't look right." };
  if (!isValidPin(pin)) return { error: "The PIN must be 6 to 8 digits." };
  if (pin !== pin2) return { error: "The two PINs don't match." };
  const pinHash = await hashPin(pin);

  const result = await transaction(async (q) => {
    const [invite] = await q.query<{ id: string; role: string; job_title: string; about: string }>(
      `SELECT id, role, job_title, about FROM invites
        WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now() FOR UPDATE`,
      [inviteToken.hash(token)],
    );
    if (!invite) return { error: "This invite link has been used, cancelled or has expired. Ask your manager for a new one." };
    if ((await q.query("SELECT 1 FROM users WHERE phone = $1", [phone])).length) {
      return { error: "This number already has a login. Log in with it instead, or ask your manager to reset your PIN." };
    }
    const [user] = await q.query<{ id: string }>(
      "INSERT INTO users (name, phone, role, pin_hash, job_title, about) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id",
      [name, phone, invite.role, pinHash, invite.job_title, invite.about],
    );
    await q.query("UPDATE invites SET used_at = now(), used_by = $2 WHERE id = $1", [invite.id, user.id]);
    return { userId: user.id, role: invite.role };
  });
  if ("error" in result) return { error: result.error };
  await startSession(result.userId);
  await trustDevice(result.userId);
  redirect(result.role === "manager" ? "/m" : "/w");
}
