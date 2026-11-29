/**
 * Timer logic for the header's auto-refresh toggle, kept free of React and the DOM so it can be
 * unit tested with fake timers.
 *
 * Guarantees:
 * - at most one interval exists at any time;
 * - no ticks while stopped or while the page is hidden;
 * - when the page becomes visible again and a full interval has passed since the last tick
 *   (or since start), it ticks once immediately, then resumes the normal interval;
 * - stop() clears everything and is safe to call repeatedly.
 */

/** Methods (not function properties) so the browser's timer functions can be passed in directly. */
export interface TimerApi {
  setInterval(fn: () => void, ms: number): unknown;
  clearInterval(id: unknown): void;
  now(): number;
}

export interface AutoRefreshOptions {
  intervalMs: number;
  onTick: () => void;
  timers: TimerApi;
  initiallyVisible: boolean;
}

export interface AutoRefreshController {
  start(): void;
  stop(): void;
  setVisible(visible: boolean): void;
  /** True while started but paused because the page is hidden. */
  isPaused(): boolean;
}

export const AUTO_REFRESH_INTERVAL_MS = 60_000;

export function createAutoRefresh({
  intervalMs,
  onTick,
  timers,
  initiallyVisible,
}: AutoRefreshOptions): AutoRefreshController {
  let running = false;
  let visible = initiallyVisible;
  let intervalId: unknown = null;
  let lastTickAt = 0;

  const tick = () => {
    lastTickAt = timers.now();
    onTick();
  };

  const arm = () => {
    if (intervalId === null) intervalId = timers.setInterval(tick, intervalMs);
  };

  const disarm = () => {
    if (intervalId !== null) {
      timers.clearInterval(intervalId);
      intervalId = null;
    }
  };

  return {
    start() {
      if (running) return;
      running = true;
      lastTickAt = timers.now();
      if (visible) arm();
    },
    stop() {
      running = false;
      disarm();
    },
    setVisible(next) {
      if (next === visible) return;
      visible = next;
      if (!running) return;
      if (!visible) {
        disarm();
        return;
      }
      if (timers.now() - lastTickAt >= intervalMs) tick();
      arm();
    },
    isPaused() {
      return running && !visible;
    },
  };
}
