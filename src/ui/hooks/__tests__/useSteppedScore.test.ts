import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useSteppedScore } from "../useSteppedScore";
import { usePreferences, DEFAULT_PACING } from "@/state/usePreferences";

describe("useSteppedScore", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    usePreferences.setState({ pacing: DEFAULT_PACING });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("front peg holds at old visual through the delay, then steps to target", () => {
    const { result, rerender } = renderHook(
      ({ target }) => useSteppedScore(target, true, 100, 50),
      { initialProps: { target: 0 } },
    );
    expect(result.current.visual).toBe(0);
    expect(result.current.stepping).toBe(false);

    rerender({ target: 3 });

    // During the pre-step delay, visual stays at 0 but stepping is true.
    act(() => {
      vi.advanceTimersByTime(50);
    });
    expect(result.current.visual).toBe(0);
    expect(result.current.stepping).toBe(true);

    // After the delay, first step fires.
    act(() => {
      vi.advanceTimersByTime(50);
    });
    expect(result.current.visual).toBe(1);

    act(() => {
      vi.advanceTimersByTime(50);
    });
    expect(result.current.visual).toBe(2);

    act(() => {
      vi.advanceTimersByTime(50);
    });
    expect(result.current.visual).toBe(3);
    expect(result.current.stepping).toBe(false);

    // Beyond target: no further steps.
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(result.current.visual).toBe(3);
  });

  it("trail peg waits delay then snaps directly to target (no per-hole steps)", () => {
    const { result, rerender } = renderHook(
      ({ target }) => useSteppedScore(target, false, 100, 50),
      { initialProps: { target: 0 } },
    );
    rerender({ target: 4 });

    // Mid-delay: still at old visual.
    act(() => {
      vi.advanceTimersByTime(80);
    });
    expect(result.current.visual).toBe(0);

    // After delay: jumps directly to target (no intermediate values).
    act(() => {
      vi.advanceTimersByTime(20);
    });
    expect(result.current.visual).toBe(4);
    expect(result.current.stepping).toBe(false);
  });

  it("re-target mid-step cancels pending and continues from current visual", () => {
    const { result, rerender } = renderHook(
      ({ target }) => useSteppedScore(target, true, 50, 50),
      { initialProps: { target: 0 } },
    );
    rerender({ target: 5 });
    act(() => { vi.advanceTimersByTime(50); }); // visual=1 (first step after delay)
    act(() => { vi.advanceTimersByTime(50); }); // visual=2
    expect(result.current.visual).toBe(2);

    // Re-target while still stepping toward 5. Effect re-runs, cancels the
    // pending step, and schedules from current visual (2) after delay (50ms).
    rerender({ target: 8 });
    act(() => { vi.advanceTimersByTime(50); }); // visual=3 (continues from 2)
    expect(result.current.visual).toBe(3);

    // Walk to new target.
    act(() => { vi.advanceTimersByTime(250); });
    expect(result.current.visual).toBe(8);
    expect(result.current.stepping).toBe(false);
  });

  it("pacing=instant jumps visual directly to target with no scheduling", () => {
    usePreferences.setState({ pacing: "instant" });
    const { result, rerender } = renderHook(
      ({ target }) => useSteppedScore(target, true, 1000, 1000),
      { initialProps: { target: 0 } },
    );
    rerender({ target: 12 });
    // No timer advance — visual should already be at target.
    expect(result.current.visual).toBe(12);
    expect(result.current.stepping).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("unmount cancels all pending timers (no leak)", () => {
    const { rerender, unmount } = renderHook(
      ({ target }) => useSteppedScore(target, true, 100, 50),
      { initialProps: { target: 0 } },
    );
    rerender({ target: 6 });
    act(() => { vi.advanceTimersByTime(150); });

    unmount();
    act(() => { vi.advanceTimersByTime(1000); });
    expect(vi.getTimerCount()).toBe(0);
  });

  it("no-op when target equals previous target", () => {
    const { result, rerender } = renderHook(
      ({ target }) => useSteppedScore(target, true, 100, 50),
      { initialProps: { target: 5 } },
    );
    expect(result.current.visual).toBe(5);
    rerender({ target: 5 });
    act(() => { vi.advanceTimersByTime(500); });
    expect(result.current.visual).toBe(5);
    expect(vi.getTimerCount()).toBe(0);
  });
});
