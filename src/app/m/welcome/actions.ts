"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireManager } from "@/lib/auth";
import { presetById, RADIUS_CHOICES, type JobDefaults } from "@/lib/presets";
import { saveSettings } from "@/lib/settings";

export type WelcomeState = { error?: string } | null;

const STEP_KEYS: [keyof JobDefaults, string][] = [
  ["requireSelfie", "require_selfie"],
  ["requireWorkPhotos", "require_work_photos"],
  ["requireNotes", "require_notes"],
  ["requireCustomerCode", "require_customer_code"],
  ["requireSignature", "require_signature"],
  ["requireLeavePhoto", "require_leave_photo"],
];

// The welcome questions: who the company is and what its work looks like. The answers
// set the company name, what the team is called, the check-in distance and the proof
// steps every new job starts with. They can be answered again any time from Settings.
export async function saveWelcome(_prev: WelcomeState, form: FormData): Promise<WelcomeState> {
  await requireManager();
  const companyName = String(form.get("companyName") ?? "").trim().slice(0, 80);
  const preset = presetById(String(form.get("industry") ?? ""));
  const member = String(form.get("member") ?? "").trim().slice(0, 30);
  const defaultRadius = Number(form.get("defaultRadius"));
  if (!companyName) return { error: "Enter your company name." };
  if (!preset) return { error: "Choose the kind of work your team does." };
  if (!member) return { error: "Enter what you call one person on your team, e.g. Technician." };
  if (!RADIUS_CHOICES.some((c) => c.value === defaultRadius)) return { error: "Choose how big your sites usually are." };

  const jobDefaults = Object.fromEntries(STEP_KEYS.map(([k, name]) => [k, form.get(name) === "on"])) as JobDefaults;
  await saveSettings({
    companyName,
    industry: preset.id,
    member: member.charAt(0).toUpperCase() + member.slice(1),
    defaultRadius,
    jobDefaults,
    onboarded: true,
  });
  revalidatePath("/", "layout");
  redirect("/m");
}
