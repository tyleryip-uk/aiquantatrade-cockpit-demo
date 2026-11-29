"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { formatTimeWithSeconds } from "@/lib/format";
import { AUTO_REFRESH_INTERVAL_MS, createAutoRefresh } from "@/lib/refresh";

/**
 * Header toggle that re-fetches the server-rendered snapshot every 60s via router.refresh().
 * Off by default and not persisted. Pauses while the tab is hidden. Client state elsewhere on the
 * page (Agent Q answer, event filters) is preserved, and Claude is never called by a refresh.
 */
export function AutoRefresh({ generatedAt }: { generatedAt: string }) {
  const router = useRouter();
  const [enabled, setEnabled] = useState(false);
  const [paused, setPaused] = useState(false);
  const [isPending, startTransition] = useTransition();

  // Read inside the timer callback without re-creating the timer on every render.
  const pendingRef = useRef(isPending);
  useEffect(() => {
    pendingRef.current = isPending;
  }, [isPending]);

  useEffect(() => {
    if (!enabled) return;

    const controller = createAutoRefresh({
      intervalMs: AUTO_REFRESH_INTERVAL_MS,
      initiallyVisible: document.visibilityState === "visible",
      timers: {
        setInterval: (fn, ms) => window.setInterval(fn, ms),
        clearInterval: (id) => window.clearInterval(id as number),
        now: () => Date.now(),
      },
      onTick: () => {
        // Skip this tick if the previous refresh has not finished, so refreshes never stack.
        if (pendingRef.current) return;
        startTransition(() => router.refresh());
      },
    });

    const onVisibilityChange = () => {
      controller.setVisible(document.visibilityState === "visible");
      setPaused(controller.isPaused());
    };

    controller.start();
    setPaused(controller.isPaused());
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      controller.stop();
      setPaused(false);
    };
  }, [enabled, router]);

  return (
    <div className="auto-refresh">
      <label className="auto-refresh-toggle">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => setEnabled(e.target.checked)}
        />
        Auto-refresh (60s)
      </label>
      <span className="muted small">
        Last refreshed <time dateTime={generatedAt}>{formatTimeWithSeconds(generatedAt)}</time>
        {isPending ? " · refreshing…" : null}
        {enabled && paused ? " · paused (tab hidden)" : null}
      </span>
    </div>
  );
}
