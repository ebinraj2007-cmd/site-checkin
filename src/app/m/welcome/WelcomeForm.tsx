"use client";

import { useState } from "react";
import { SubmitButton } from "@/components/SubmitButton";
import { useFormAction } from "@/components/useFormAction";
import { Alert, Card, Field, inputClass } from "@/components/ui";
import { plural, presetById, PRESETS, RADIUS_CHOICES, type JobDefaults } from "@/lib/presets";
import { saveWelcome } from "./actions";

const STEPS: { key: keyof JobDefaults; name: string; label: string; detail: string }[] = [
  { key: "requireLeavePhoto", name: "require_leave_photo", label: "Leaving photo", detail: "Taken when they leave. Gives you the time spent on site." },
  { key: "requireWorkPhotos", name: "require_work_photos", label: "Work photos", detail: "Before and after, or the finished work." },
  { key: "requireNotes", name: "require_notes", label: "Notes", detail: "A short report of what was done." },
  { key: "requireSelfie", name: "require_selfie", label: "Selfie", detail: "So you see who was really there." },
  { key: "requireSignature", name: "require_signature", label: "Customer signature", detail: "The customer signs on the phone screen." },
  { key: "requireCustomerCode", name: "require_customer_code", label: "Customer code", detail: "The customer gives a 4-digit code when the work is done." },
];

type Initial = {
  companyName: string;
  industry: string;
  member: string;
  defaultRadius: number;
  jobDefaults: JobDefaults | null;
};

export function WelcomeForm({ initial, first }: { initial: Initial; first: boolean }) {
  const [state, onSubmit, pending] = useFormAction(saveWelcome, null);
  const start = presetById(initial.industry);
  const [industry, setIndustry] = useState(initial.industry);
  const [member, setMember] = useState(initial.member || start?.member || "");
  const [radius, setRadius] = useState(initial.defaultRadius);
  const [steps, setSteps] = useState<JobDefaults | null>(initial.jobDefaults ?? start?.steps ?? null);

  // Picking a kind of work fills in its usual answers; each can still be changed below.
  function pick(id: string) {
    const p = presetById(id);
    setIndustry(id);
    if (!p) return;
    setMember(p.member);
    setRadius(p.radius);
    setSteps(p.steps);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <Card>
        <Field label="Company name" htmlFor="companyName" hint="Shown on the login screen and in WhatsApp messages.">
          <input
            id="companyName"
            name="companyName"
            required
            maxLength={80}
            defaultValue={initial.companyName}
            className={inputClass}
            placeholder="e.g. Cool Air Services"
          />
        </Field>
      </Card>

      <Card>
        <fieldset>
          <legend className="text-sm font-semibold text-slate-900">What kind of work does your team do?</legend>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {PRESETS.map((p) => (
              <label
                key={p.id}
                className={`flex cursor-pointer gap-3 rounded-lg border p-3 transition ${
                  industry === p.id ? "border-brand-700 bg-brand-50 ring-1 ring-brand-700" : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <input
                  type="radio"
                  name="industry"
                  value={p.id}
                  checked={industry === p.id}
                  onChange={() => pick(p.id)}
                  className="mt-1 accent-brand-700"
                  required
                />
                <span>
                  <span className="block text-sm font-semibold text-slate-900">{p.label}</span>
                  <span className="block text-xs text-slate-500">{p.example}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      </Card>

      {steps && (
        <>
          <Card>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="What do you call one person on your team?"
                htmlFor="member"
                hint={member ? `The app will say "${plural(member)}" instead of "Workers".` : undefined}
              >
                <input
                  id="member"
                  name="member"
                  required
                  maxLength={30}
                  value={member}
                  onChange={(e) => setMember(e.target.value)}
                  className={inputClass}
                />
              </Field>
              <Field label="How big are your sites, usually?" htmlFor="defaultRadius" hint="How close to the address they must be to check in.">
                <select
                  id="defaultRadius"
                  name="defaultRadius"
                  value={radius}
                  onChange={(e) => setRadius(Number(e.target.value))}
                  className={inputClass}
                >
                  {RADIUS_CHOICES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          </Card>

          <Card>
            <fieldset>
              <legend className="text-sm font-semibold text-slate-900">What should they send from each job?</legend>
              <p className="mt-1 text-xs text-slate-500">
                The arrival photo is always required. These are ticked on every new job; you can change them per job.
              </p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {STEPS.map((s) => (
                  <label key={s.key} className="flex cursor-pointer gap-3 rounded-lg border border-slate-200 p-3 hover:border-slate-300">
                    <input
                      type="checkbox"
                      name={s.name}
                      checked={steps[s.key]}
                      onChange={(e) => setSteps({ ...steps, [s.key]: e.target.checked })}
                      className="mt-1 accent-brand-700"
                    />
                    <span>
                      <span className="block text-sm font-semibold text-slate-900">{s.label}</span>
                      <span className="block text-xs text-slate-500">{s.detail}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          </Card>
        </>
      )}

      {!pending && state?.error && <Alert tone="red" shake>{state.error}</Alert>}
      <SubmitButton pending={pending} size="lg" pendingText="Saving…">
        {first ? "Finish setup" : "Save"}
      </SubmitButton>
    </form>
  );
}
