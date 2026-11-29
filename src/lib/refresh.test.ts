import { test } from "node:test";
import assert from "node:assert/strict";
import { createAutoRefresh, type TimerApi } from "./refresh";

/** Minimal fake clock: intervals fire as time advances; tracks how many are live. */
function fakeTimers() {
  let now = 0;
  let nextId = 1;
  const intervals = new Map<number, { fn: () => void; ms: number; due: number }>();
  const api: TimerApi = {
    setInterval(fn, ms) {
      const id = nextId++;
      intervals.set(id, { fn, ms, due: now + ms });
      return id;
    },
    clearInterval(id) {
      intervals.delete(id as number);
    },
    now: () => now,
  };
  const advance = (ms: number) => {
    const end = now + ms;
    for (;;) {
      let next: { id: number; due: number } | null = null;
      for (const [id, t] of intervals) {
        if (t.due <= end && (next === null || t.due < next.due)) next = { id, due: t.due };
      }
      if (next === null) break;
      now = next.due;
      const t = intervals.get(next.id)!;
      t.due += t.ms;
      t.fn();
    }
    now = end;
  };
  return { api, advance, liveCount: () => intervals.size };
}

function setup(initiallyVisible = true) {
  const timers = fakeTimers();
  let ticks = 0;
  const ctl = createAutoRefresh({
    intervalMs: 60_000,
    onTick: () => ticks++,
    timers: timers.api,
    initiallyVisible,
  });
  return { ctl, timers, ticks: () => ticks };
}

test("no ticks and no interval before start", () => {
  const { timers, ticks } = setup();
  timers.advance(300_000);
  assert.equal(ticks(), 0);
  assert.equal(timers.liveCount(), 0);
});

test("ticks once every 60s while started and visible", () => {
  const { ctl, timers, ticks } = setup();
  ctl.start();
  timers.advance(59_999);
  assert.equal(ticks(), 0);
  timers.advance(1);
  assert.equal(ticks(), 1);
  timers.advance(120_000);
  assert.equal(ticks(), 3);
});

test("repeated start does not create a second interval", () => {
  const { ctl, timers, ticks } = setup();
  ctl.start();
  ctl.start();
  assert.equal(timers.liveCount(), 1);
  timers.advance(60_000);
  assert.equal(ticks(), 1);
});

test("stop clears the interval and is safe to call twice", () => {
  const { ctl, timers, ticks } = setup();
  ctl.start();
  ctl.stop();
  ctl.stop();
  assert.equal(timers.liveCount(), 0);
  timers.advance(300_000);
  assert.equal(ticks(), 0);
});

test("pauses while hidden", () => {
  const { ctl, timers, ticks } = setup();
  ctl.start();
  ctl.setVisible(false);
  assert.equal(ctl.isPaused(), true);
  assert.equal(timers.liveCount(), 0);
  timers.advance(300_000);
  assert.equal(ticks(), 0);
});

test("on return after a full interval, ticks immediately then resumes", () => {
  const { ctl, timers, ticks } = setup();
  ctl.start();
  timers.advance(30_000);
  ctl.setVisible(false);
  timers.advance(90_000);
  ctl.setVisible(true);
  assert.equal(ticks(), 1);
  assert.equal(ctl.isPaused(), false);
  timers.advance(60_000);
  assert.equal(ticks(), 2);
});

test("on quick return, does not tick early", () => {
  const { ctl, timers, ticks } = setup();
  ctl.start();
  timers.advance(10_000);
  ctl.setVisible(false);
  timers.advance(5_000);
  ctl.setVisible(true);
  assert.equal(ticks(), 0);
});

test("hide/show cycles never leave more than one interval", () => {
  const { ctl, timers } = setup();
  ctl.start();
  for (let i = 0; i < 5; i++) {
    ctl.setVisible(false);
    ctl.setVisible(true);
    ctl.setVisible(true);
  }
  assert.equal(timers.liveCount(), 1);
});

test("starting while hidden waits for visibility", () => {
  const { ctl, timers, ticks } = setup(false);
  ctl.start();
  assert.equal(timers.liveCount(), 0);
  assert.equal(ctl.isPaused(), true);
  timers.advance(120_000);
  assert.equal(ticks(), 0);
  ctl.setVisible(true);
  assert.equal(ticks(), 1);
  assert.equal(timers.liveCount(), 1);
});

test("visibility changes while stopped do nothing", () => {
  const { ctl, timers, ticks } = setup();
  ctl.setVisible(false);
  timers.advance(120_000);
  ctl.setVisible(true);
  assert.equal(ticks(), 0);
  assert.equal(timers.liveCount(), 0);
  assert.equal(ctl.isPaused(), false);
});
