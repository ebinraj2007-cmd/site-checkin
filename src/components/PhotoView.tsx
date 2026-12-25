"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

// A photo that opens full screen inside the app. A plain link would leave the home-screen
// app for a browser page.
export function PhotoView({ src, alt, className, children }: { src: string; alt: string; className?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={`Open ${alt}`} className={className}>
        {children}
      </button>
      {open &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={alt}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 px-3 pt-[max(4rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]"
          >
            <button
              type="button"
              autoFocus
              className="absolute top-[max(1rem,env(safe-area-inset-top))] right-4 rounded-full bg-white/20 px-4 py-2 text-sm font-semibold text-white"
            >
              Close
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element -- private, auth-checked image */}
            <img src={src} alt={alt} className="max-h-full max-w-full rounded-lg object-contain" />
          </div>,
          document.body,
        )}
    </>
  );
}
