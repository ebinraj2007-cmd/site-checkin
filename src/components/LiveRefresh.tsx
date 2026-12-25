"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// Reloads the page's data every `seconds` while it is on screen, and at once when the
// person comes back to it, so check-ins show up without pressing reload.
export function LiveRefresh({ seconds }: { seconds: number }) {
  const router = useRouter();
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const timer = setInterval(refresh, seconds * 1000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router, seconds]);
  return null;
}
