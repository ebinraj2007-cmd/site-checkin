"use client";

import { useEffect, useState } from "react";
import { buttonClass, Spinner, Tick } from "./ui";

// Makes the PDF, then saves it. On a phone it opens the phone's own sheet instead (Save to
// Files, WhatsApp, Mail): a plain download would take over a home-screen app.
export function DownloadPdf({ search, hasPhotos }: { search: string; hasPhotos: boolean }) {
  const [photos, setPhotos] = useState(false);
  const [state, setState] = useState<"idle" | "making" | "ready" | "done">("idle");
  const [file, setFile] = useState<File | null>(null); // waiting for a tap to be shared
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (state !== "done") return;
    const timer = setTimeout(() => setState("idle"), 2500);
    return () => clearTimeout(timer);
  }, [state]);

  async function share(pdf: File) {
    try {
      await navigator.share({ files: [pdf] });
      setFile(null);
      setState("done");
    } catch (e) {
      // Closed without choosing, or the phone wants a fresh tap because making it took long.
      setFile(pdf);
      setState("ready");
      if ((e as Error).name !== "AbortError" && (e as Error).name !== "NotAllowedError") save(pdf);
    }
  }

  function save(pdf: File) {
    const url = URL.createObjectURL(pdf);
    const a = document.createElement("a");
    a.href = url;
    a.download = pdf.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    setFile(null);
    setState("done");
  }

  async function make() {
    if (file) return share(file);
    setState("making");
    setError(null);
    try {
      const res = await fetch(`/api/report?${search}${photos ? "&photos=1" : ""}`);
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Couldn't make the PDF. Try again.");
      const name = res.headers.get("content-disposition")?.match(/filename="([^"]+)"/)?.[1] ?? "work-report.pdf";
      const pdf = new File([await res.blob()], name, { type: "application/pdf" });
      const phone = window.matchMedia("(pointer: coarse)").matches;
      if (phone && navigator.canShare?.({ files: [pdf] })) await share(pdf);
      else save(pdf);
    } catch (e) {
      setState("idle");
      setError(e instanceof TypeError ? "No internet connection, or it took too long. Try fewer days or no photos." : (e as Error).message);
    }
  }

  return (
    <div className="space-y-3">
      {hasPhotos && (
        <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-slate-700">
          <input
            type="checkbox"
            checked={photos}
            onChange={(e) => {
              setPhotos(e.target.checked);
              setFile(null);
              setState("idle");
            }}
            disabled={state === "making"}
            className="h-5 w-5 shrink-0"
          />
          Put the photos in the PDF
        </label>
      )}
      <button type="button" onClick={make} disabled={state === "making"} className={buttonClass("primary", "lg", "sm:w-auto")}>
        {state === "making" ? (
          <>
            <Spinner /> Making the PDF…
          </>
        ) : state === "ready" ? (
          "Save or send the PDF"
        ) : state === "done" ? (
          <>
            <Tick draw className="h-5 w-5" /> Done
          </>
        ) : (
          "Download PDF"
        )}
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
