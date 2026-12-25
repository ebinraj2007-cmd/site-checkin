"use client";

import { ActionResult } from "@/components/ActionResult";
import { SubmitButton } from "@/components/SubmitButton";
import { useFormAction } from "@/components/useFormAction";
import { RoleFields } from "@/components/RoleFields";
import { Field, inputClass } from "@/components/ui";
import { createInviteAction } from "../actions";

export function InviteForm({ member }: { member: string }) {
  const [state, onSubmit, pending] = useFormAction(createInviteAction, null);
  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Access" htmlFor="invite-role">
          <select id="invite-role" name="role" defaultValue="worker" className={inputClass}>
            <option value="worker">{member}: gets jobs and checks in</option>
            <option value="manager">Manager: creates jobs and sees everything</option>
          </select>
        </Field>
        <Field label="Their name" htmlFor="invite-name" hint="Optional. They can type it themselves.">
          <input id="invite-name" name="name" maxLength={80} className={inputClass} />
        </Field>
        <RoleFields prefix="invite-" />
      </div>
      <SubmitButton pending={pending} pendingText="Making link…">
        Create invite link
      </SubmitButton>
      <ActionResult state={state} whatsappLabel="Send on WhatsApp" />
    </form>
  );
}
