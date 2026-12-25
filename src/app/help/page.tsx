import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Card } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { plural } from "@/lib/presets";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "How to use it" };

// The guide: what to do, in order, for managers and for the people who check in.
export default async function HelpPage() {
  const [me, settings] = await Promise.all([requireUser(), getSettings()]);
  const member = settings.member.toLowerCase();
  const members = plural(settings.member).toLowerCase();
  const manager = me.role === "manager";

  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <Link href={manager ? "/m" : "/w"} className="text-sm font-semibold text-brand-800">
        ← Back
      </Link>
      <h1 className="mt-3 text-2xl font-bold tracking-tight">How to use {settings.companyName}</h1>
      <p className="mt-2 text-sm text-slate-600">
        Managers send jobs. {plural(settings.member)} go to the site and prove they were there with a photo that only works at
        the address. {manager ? "Your part comes first, then theirs." : "Your part is below."}
      </p>

      <nav className="mt-5 flex flex-wrap gap-2 text-sm">
        {manager && <Jump href="#manager">For managers</Jump>}
        <Jump href="#phone">Set up your phone</Jump>
        <Jump href="#job">Doing a job</Jump>
        <Jump href="#problems">If something goes wrong</Jump>
      </nav>

      {manager && (
        <Section id="manager" title="For managers">
          <Steps>
            <Step title="Invite your team">
              Go to <b>Team</b> → choose the role → <b>Create invite link</b> → <b>Send on WhatsApp</b>. They open the link,
              type their name and number, and choose their own PIN. Choose their role, like <b>ELV technician</b>, and tap the jobs they do. Each link works once, for 7 days. Want to set the PIN
              yourself? Use <b>Or add someone yourself</b> on the same page.
            </Step>
            <Step title="Create a job">
              Tap <b>+ New job</b>. Pick the {member}, tap one of the <b>usual jobs</b> (or type your own title), set the time, and search the address (drag the pin
              if it&apos;s off). Tick what they must send: the boxes start with the answers you gave when you set up. Save,
              and they get a phone notification. If they haven&apos;t turned alerts on, you get a WhatsApp button instead.
              Every job also gets its own login PIN. It&apos;s saved on the job page and goes in the WhatsApp message, and it
              stops working when the job is finished or cancelled.
            </Step>
            <Step title="Watch the day on Today">
              Late jobs (no check-in 15 minutes after the start), who is on site now, and the latest check-ins. You get a
              notification when someone arrives or finishes.
            </Step>
            <Step title="See the proof">
              Open any job: the photos with their time, distance from the site, a map of where each was taken, notes, the
              signature and the time spent on site.
            </Step>
            <Step title="Check the Review tab">
              Photos sent &quot;for approval&quot; (wrong pin, no GPS) and anything that looks off land here. Approve or reject
              each one with a note. Until you approve, they don&apos;t count.
            </Step>
            <Step title="Change roles and people">
              <b>Team</b> → tap a person: change their role between {member} and manager, reset their PIN, or turn them off
              when they leave. Turning someone off logs them out everywhere.
            </Step>
            <Step title="Make a report">
              Go to <b>Reports</b>. Pick a day, week or month, or type what you want, like <b>last week</b>, a person&apos;s name or
              a place. You see the jobs, the hours and who did them. Tap <b>Download PDF</b> to save it or send it on WhatsApp, with
              or without the photos.
            </Step>
            <Step title="Export">
              <b>Jobs</b> → <b>Export CSV</b> gives every job and check-in time, for payroll or customer records.
            </Step>
            <Step title="Change your setup">
              <b>Settings</b> → <b>Company questions</b> to change your kind of work, what you call your team, site size and
              the proof steps. Settings also has the timezone, country code and fingerprint login.
            </Step>
          </Steps>
        </Section>
      )}

      <Section id="phone" title="Set up your phone (once)">
        <Steps>
          <Step title="Open the link on your phone">
            Log in with your mobile number and PIN{manager ? "" : ", or open the invite link your manager sent you"}.
          </Step>
          <Step title="Add it to your home screen">
            <b>iPhone:</b> in Safari, tap Share → <b>Add to Home Screen</b>, then open it from the home screen.{" "}
            <b>Android:</b> in Chrome, tap <b>Install app</b> (or ⋮ → Add to Home screen).
          </Step>
          <Step title="Turn on job alerts">
            Tap <b>Turn on job alerts</b> and allow notifications, so new jobs reach you.
          </Step>
          <Step title="Allow camera and location">
            The app asks the first time you take a photo. Both are needed to check in.
          </Step>
        </Steps>
      </Section>

      <Section id="job" title={manager ? `Doing a job (what your ${members} do)` : "Doing a job"}>
        <Steps>
          <Step title="Open the job">Tap the notification, or open the app and pick the job. Tap <b>Directions</b> for Google Maps.</Step>
          <Step title="At the site, take the arrival photo">
            Tap <b>I&apos;m here: take arrival photo</b>. The camera only takes the photo when you are close enough to the
            address. The time and place are stamped on it.
          </Step>
          <Step title="Do the steps the job asks for">
            Work photos, notes, the customer&apos;s signature or their 4-digit code, if the job asks. The customer gives you
            the code when the work is done.
          </Step>
          <Step title="Finish">
            Tap <b>Take leaving photo &amp; finish</b> before you leave the site (or <b>Finish job</b> if there&apos;s no
            leaving photo).
          </Step>
        </Steps>
      </Section>

      <Section id="problems" title="If something goes wrong">
        <ul className="list-disc space-y-2 pl-5 text-sm text-slate-700">
          <li>
            <b>&quot;Too far from the site&quot; but you are there:</b> tap <b>Can&apos;t check in here? Send for approval</b>,
            give the reason, and carry on. Your manager approves it.
          </li>
          <li>
            <b>No camera or location:</b> turn them back on in the phone&apos;s settings for your browser or the app, then
            reopen it.
          </li>
          <li>
            <b>No job alerts:</b> on iPhone, alerts only work from the home-screen app. Open it from there and tap{" "}
            <b>Turn on job alerts</b> again.
          </li>
          <li>
            <b>The customer isn&apos;t there for the code or signature:</b> tap <b>Skip with a reason</b>.
          </li>
          <li>
            <b>Forgot your PIN or lost your phone:</b> {manager ? "another manager resets it on Team, or use the setup code on the log in page." : "ask your manager to reset it."}
          </li>
        </ul>
      </Section>
    </main>
  );
}

function Jump({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className="rounded-full border border-slate-200 bg-white px-3 py-1 font-semibold text-slate-700 hover:border-slate-300">
      {children}
    </a>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="reveal mt-8 scroll-mt-4">
      <h2 className="mb-3 text-lg font-bold">{title}</h2>
      <Card>{children}</Card>
    </section>
  );
}

function Steps({ children }: { children: ReactNode }) {
  return <ol className="space-y-4 [counter-reset:step]">{children}</ol>;
}

function Step({ title, children }: { title: string; children: ReactNode }) {
  return (
    <li className="grid grid-cols-[1.75rem_1fr] gap-3 [counter-increment:step]">
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-50 text-sm font-bold text-brand-800 before:content-[counter(step)]" />
      <div>
        <p className="font-semibold text-slate-900">{title}</p>
        <p className="mt-0.5 text-sm leading-relaxed text-slate-600">{children}</p>
      </div>
    </li>
  );
}
