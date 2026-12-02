"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type LiveState = "connecting" | "live" | "offline";

/**
 * Subscribes to /api/events and re-renders the current page (router.refresh keeps client state and scroll)
 * when something changes. Refreshes wait while the tab is hidden and run once it's visible again.
 * Shows a small "Live" dot in the top bar.
 */
export function LiveUpdates() {
  const router = useRouter();
  const [state, setState] = useState<LiveState>("connecting");

  useEffect(() => {
    if (typeof EventSource === "undefined") return;
    const source = new EventSource("/api/events");
    let pending = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const refresh = () => {
      if (document.hidden) {
        pending = true;
        return;
      }
      pending = false;
      clearTimeout(timer);
      timer = setTimeout(() => router.refresh(), 300); // collapse bursts into one refresh
    };
    const onVisible = () => {
      if (!document.hidden && pending) refresh();
    };

    source.addEventListener("ready", () => setState("live"));
    source.addEventListener("change", refresh);
    source.onerror = () => setState(source.readyState === EventSource.CLOSED ? "offline" : "connecting");
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      clearTimeout(timer);
      source.close();
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [router]);

  const label = state === "live" ? "Live" : state === "connecting" ? "Reconnecting" : "Offline";
  const dot = state === "live" ? "bg-success" : state === "connecting" ? "bg-accent-2" : "bg-danger";
  return (
    <span
      className="hidden items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 text-sm text-text/80 sm:flex"
      title={state === "live" ? "This page updates by itself when monitors, incidents or deploys change." : "Live updates paused; retrying."}
    >
      <span className={`h-2 w-2 rounded-full ${dot} ${state === "live" ? "animate-pulse" : ""}`} aria-hidden="true" />
      <span aria-live="polite">{label}</span>
    </span>
  );
}
