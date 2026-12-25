import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmButton } from "@/components/ConfirmButton";
import { Badge, Card, PageTitle } from "@/components/ui";
import { requireManager } from "@/lib/auth";
import { pendingInvites } from "@/lib/invites";
import { displayPhone } from "@/lib/phone";
import { plural } from "@/lib/presets";
import { getSettings } from "@/lib/settings";
import { formatDateTime } from "@/lib/time";
import { listUsers } from "@/lib/users";
import { cancelInviteAction } from "../actions";
import { AddWorkerForm } from "./AddWorkerForm";
import { InviteForm } from "./InviteForm";

export const metadata: Metadata = { title: "Team" };

export default async function WorkersPage() {
  const me = await requireManager();
  const [users, invites, settings] = await Promise.all([listUsers(), pendingInvites(), getSettings()]);
  const members = plural(settings.member).toLowerCase();
  return (
    <div className="space-y-6">
      <PageTitle
        title="Team"
        subtitle={`Managers create jobs and see everything. ${plural(settings.member)} get jobs and check in. Everyone logs in with their mobile number and PIN.`}
      />
      <Card>
        <h2 className="text-base font-bold">Invite someone</h2>
        <p className="mb-3 mt-1 text-sm text-slate-500">
          Make a link and send it on WhatsApp. They open it, enter their name and number, and choose their own PIN.
        </p>
        <InviteForm member={settings.member} />
        {invites.length > 0 && (
          <div className="mt-5 border-t border-slate-100 pt-4">
            <h3 className="text-sm font-semibold text-slate-700">Invites not used yet</h3>
            <ul className="mt-2 divide-y divide-slate-100">
              {invites.map((i) => (
                <li key={i.id} className="flex items-center gap-3 py-2 text-sm">
                  <span className="min-w-0 flex-1 truncate">
                    {i.name ?? "Anyone with the link"}{" "}
                    <span className="text-slate-500">
                      · {i.job_title || (i.role === "manager" ? "Manager" : settings.member)} · ends {formatDateTime(i.expires_at, settings.timezone)}
                    </span>
                  </span>
                  <form action={cancelInviteAction.bind(null, i.id)}>
                    <ConfirmButton variant="secondary" confirm="Cancel this invite? The link will stop working.">
                      Cancel
                    </ConfirmButton>
                  </form>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>
      <details className="group rounded-xl border border-slate-200 bg-white p-4">
        <summary className="cursor-pointer text-sm font-semibold text-slate-700">
          Or add someone yourself, and choose their PIN for them
        </summary>
        <div className="mt-4">
          <AddWorkerForm member={settings.member} />
        </div>
      </details>
      <h2 className="text-base font-bold">
        Your team <span className="font-normal text-slate-500">({users.length})</span>
      </h2>
      {users.length === 1 && (
        <p className="-mt-4 text-sm text-slate-500">Only you so far. Invite your {members} above.</p>
      )}
      <Card className="divide-y divide-slate-100 p-0">
        {users.map((u) => (
          <Link key={u.id} href={`/m/workers/${u.id}`} className="flex items-center gap-3 p-3.5 hover:bg-slate-50">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-200 font-bold text-slate-600">
              {u.name.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className={`truncate font-semibold ${u.active ? "" : "text-slate-400 line-through"}`}>
                {u.name}
                {u.id === me.id && <span className="ml-1 font-normal text-slate-500">(you)</span>}
              </p>
              {u.job_title && <p className="truncate text-sm font-semibold text-slate-700">{u.job_title}</p>}
              {u.about && <p className="line-clamp-3 text-sm whitespace-pre-line text-slate-600">{u.about}</p>}
              <p className="truncate text-sm text-slate-500">
                {displayPhone(u.phone)} · {u.open_jobs} open job{u.open_jobs === 1 ? "" : "s"}
              </p>
            </div>
            <div className="flex flex-col items-end gap-1">
              {u.role === "manager" && <Badge tone="blue">Manager</Badge>}
              {u.active && u.passkeys > 0 && <Badge tone="green">Fingerprint</Badge>}
              {!u.active ? (
                <Badge tone="gray">Inactive</Badge>
              ) : (
                <Badge tone={u.devices ? "green" : "amber"}>{u.devices ? "Alerts on" : "Alerts off"}</Badge>
              )}
            </div>
          </Link>
        ))}
      </Card>
    </div>
  );
}
