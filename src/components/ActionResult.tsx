import type { FormState } from "@/app/m/actions";
import { CopyButton } from "./CopyButton";
import { Alert, LinkButton, WhatsAppIcon } from "./ui";

// Shows a form's result; offers the WhatsApp message when the action produced one.
export function ActionResult({ state, whatsappLabel = "Send on WhatsApp" }: { state: FormState; whatsappLabel?: string }) {
  if (!state) return null;
  if (state.error) return <Alert tone="red" shake>{state.error}</Alert>;
  return (
    <div className="space-y-2">
      {state.message && <Alert tone="green">{state.message}</Alert>}
      {state.link && (
        <p className="break-all rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700">{state.link}</p>
      )}
      <div className="flex flex-wrap gap-2">
        {state.whatsappUrl && (
          <LinkButton href={state.whatsappUrl} external variant="whatsapp">
            <WhatsAppIcon /> {whatsappLabel}
          </LinkButton>
        )}
        {state.link && <CopyButton text={state.link} label="Copy link" />}
      </div>
    </div>
  );
}
