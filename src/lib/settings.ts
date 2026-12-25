import "server-only";
import { cache } from "react";
import { query } from "./db";
import { DEFAULT_STEPS, type JobDefaults } from "./presets";

export type Settings = {
  companyName: string;
  countryCode: string; // calling code without "+", e.g. "971"
  timezone: string; // IANA name, e.g. "Asia/Dubai"
  defaultRadius: number; // metres
  industry: string; // a preset id from presets.ts, "" until the welcome questions are answered
  member: string; // what one person on the team is called, e.g. "Technician"
  jobDefaults: JobDefaults; // proof steps a new job starts with
  onboarded: boolean; // the welcome questions have been answered
};

const DEFAULTS: Settings = {
  companyName: "Site Check-in",
  countryCode: "",
  timezone: "UTC",
  defaultRadius: 150,
  industry: "",
  member: "Worker",
  jobDefaults: DEFAULT_STEPS,
  onboarded: false,
};

const KEYS: Record<keyof Settings, string> = {
  companyName: "company_name",
  countryCode: "country_code",
  timezone: "timezone",
  defaultRadius: "default_radius",
  industry: "industry",
  member: "member_label",
  jobDefaults: "job_defaults",
  onboarded: "onboarded",
};

export const getSettings = cache(async (): Promise<Settings> => {
  const rows = await query<{ key: string; value: string }>("SELECT key, value FROM settings");
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const radius = Number(map.get(KEYS.defaultRadius));
  return {
    companyName: map.get(KEYS.companyName) || DEFAULTS.companyName,
    countryCode: map.get(KEYS.countryCode) ?? DEFAULTS.countryCode,
    timezone: validTimezone(map.get(KEYS.timezone)) ?? DEFAULTS.timezone,
    defaultRadius: Number.isFinite(radius) && radius > 0 ? radius : DEFAULTS.defaultRadius,
    industry: map.get(KEYS.industry) ?? DEFAULTS.industry,
    member: map.get(KEYS.member) || DEFAULTS.member,
    jobDefaults: parseJobDefaults(map.get(KEYS.jobDefaults)),
    // Companies set up before the welcome questions existed count as set up.
    onboarded: map.get(KEYS.onboarded) === "1" || (map.has(KEYS.companyName) && !map.has(KEYS.onboarded)),
  };
});

export async function saveSettings(values: Partial<Settings>) {
  for (const [field, value] of Object.entries(values)) {
    if (value === undefined) continue;
    const stored =
      field === "jobDefaults" ? JSON.stringify(value) : field === "onboarded" ? (value ? "1" : "0") : String(value);
    await setSetting(KEYS[field as keyof Settings], stored);
  }
}

function parseJobDefaults(raw: string | undefined): JobDefaults {
  if (!raw) return DEFAULT_STEPS;
  try {
    const v = JSON.parse(raw) as Partial<Record<keyof JobDefaults, unknown>>;
    const out = { ...DEFAULT_STEPS };
    for (const k of Object.keys(out) as (keyof JobDefaults)[]) if (typeof v[k] === "boolean") out[k] = v[k] as boolean;
    return out;
  } catch {
    return DEFAULT_STEPS;
  }
}

export async function getSetting(key: string): Promise<string | null> {
  const rows = await query<{ value: string }>("SELECT value FROM settings WHERE key = $1", [key]);
  return rows[0]?.value ?? null;
}

export async function setSetting(key: string, value: string) {
  await query(
    `INSERT INTO settings (key, value) VALUES ($1, $2)
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
    [key, value],
  );
}

export function validTimezone(tz: string | null | undefined): string | null {
  if (!tz) return null;
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return tz;
  } catch {
    return null;
  }
}

// "Workers must log in with fingerprint or face": once a worker has a passkey, their PIN
// stops working (see passkeys.ts). getSessionUser in auth.ts reads this key in SQL too.
const REQUIRE_PASSKEYS = "require_passkeys";

export async function passkeysRequired(): Promise<boolean> {
  return (await getSetting(REQUIRE_PASSKEYS)) === "1";
}

export async function setPasskeysRequired(on: boolean) {
  await setSetting(REQUIRE_PASSKEYS, on ? "1" : "0");
}
