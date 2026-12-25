"use client";

import { ActionResult } from "@/components/ActionResult";
import { SubmitButton } from "@/components/SubmitButton";
import { useFormAction } from "@/components/useFormAction";
import { RoleFields } from "@/components/RoleFields";
import { Field, inputClass } from "@/components/ui";
import { createWorker } from "../actions";

export function AddWorkerForm({ member }: { member: string }) {
  const [state, onSubmit, pending] = useFormAction(createWorker, null);
  return (
    <form onSubmit={onSubmit} key={state?.ok ? state.message : "form"} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Name" htmlFor="name">
          <input id="name" name="name" required maxLength={80} className={`${inputClass} tick-when-ok`} />
        </Field>
        <Field label="Mobile number" htmlFor="phone" hint="Their login. Also used for WhatsApp.">
          <input id="phone" name="phone" type="tel" pattern="[\d\s+.\(\)\-]{7,20}" title="A full mobile number" required className={`${inputClass} tick-when-ok`} placeholder="050 123 4567" />
        </Field>
        <Field label="PIN" htmlFor="pin" hint="Leave empty to make one up.">
          <input id="pin" name="pin" inputMode="numeric" pattern="\d{6,8}" maxLength={8} className={inputClass} />
        </Field>
        <Field label="Access" htmlFor="role">
          <select id="role" name="role" defaultValue="worker" className={inputClass}>
            <option value="worker">{member}: gets jobs and checks in</option>
            <option value="manager">Manager: creates jobs and sees everything</option>
          </select>
        </Field>
        <RoleFields />
      </div>
      <SubmitButton pending={pending} pendingText="Adding…">Add {member.toLowerCase()}</SubmitButton>
      <ActionResult state={state} whatsappLabel="Send login on WhatsApp" />
    </form>
  );
}
