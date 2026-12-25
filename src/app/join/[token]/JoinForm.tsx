"use client";

import { SubmitButton } from "@/components/SubmitButton";
import { useFormAction } from "@/components/useFormAction";
import { Alert, Card, Field, inputClass } from "@/components/ui";
import { joinAction } from "./actions";

export function JoinForm({ token, name }: { token: string; name: string }) {
  const [state, onSubmit, pending] = useFormAction(joinAction.bind(null, token), null);
  return (
    <Card>
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Your name" htmlFor="name">
          <input id="name" name="name" required maxLength={80} defaultValue={name} autoComplete="name" className={`${inputClass} tick-when-ok`} />
        </Field>
        <Field label="Your mobile number" htmlFor="phone">
          <input id="phone" name="phone" type="tel" pattern="[\d\s+.\(\)\-]{7,20}" title="A full mobile number" required autoComplete="tel" className={`${inputClass} tick-when-ok`} placeholder="050 123 4567" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Choose a PIN" htmlFor="pin" hint="6–8 digits">
            <input id="pin" name="pin" type="password" inputMode="numeric" pattern="\d{6,8}" required autoComplete="new-password" className={`${inputClass} tick-when-ok`} />
          </Field>
          <Field label="Repeat PIN" htmlFor="pin2">
            <input id="pin2" name="pin2" type="password" inputMode="numeric" pattern="\d{6,8}" required autoComplete="new-password" className={`${inputClass} tick-when-ok`} />
          </Field>
        </div>
        {!pending && state?.error && <Alert tone="red" shake>{state.error}</Alert>}
        <SubmitButton pending={pending} size="lg" pendingText="Creating…">
          Create my login
        </SubmitButton>
      </form>
    </Card>
  );
}
