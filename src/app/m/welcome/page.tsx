import type { Metadata } from "next";
import { requireManager } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { WelcomeForm } from "./WelcomeForm";

export const metadata: Metadata = { title: "About your company" };

export default async function WelcomePage() {
  await requireManager();
  const s = await getSettings();
  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6">
        {!s.onboarded && <p className="text-sm font-semibold text-brand-700">Step 2 of 2</p>}
        <h1 className="mt-1 text-2xl font-bold tracking-tight">Tell us about your company</h1>
        <p className="mt-2 text-sm text-slate-600">
          We&apos;ll set the app up for your kind of work. You can change any of this later, and on each job.
        </p>
      </div>
      <WelcomeForm
        initial={{
          companyName: s.onboarded ? s.companyName : "",
          industry: s.industry,
          member: s.onboarded ? s.member : "",
          defaultRadius: s.defaultRadius,
          jobDefaults: s.onboarded ? s.jobDefaults : null,
        }}
        first={!s.onboarded}
      />
    </div>
  );
}
