import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useRevealSequence } from "../useRevealSequence";
import { usePreferences, DEFAULT_PACING } from "@/state/usePreferences";

describe("useRevealSequence", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    usePreferences.setState({ pacing: DEFAULT_PACING });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("starts at step 0 and walks to totalSteps at the cadence", () => {
    const { result } = renderHook(() => useRevealSequence(3, 100, true));
    expect(result.current.step).toBe(0);
    expect(result.current.done).toBe(false);

    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(result.current.step).toBe(1);

    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(result.current.step).toBe(2);

    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(result.current.step).toBe(3);
    expect(result.current.done).toBe(true);

    // Beyond final step: nothing further scheduled.
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(result.current.step).toBe(3);
  });

  it("does not start while disabled and starts on enable", () => {
    const { result, rerender } = renderHook(
      ({ enabled }) => useRevealSequence(2, 100, enabled),
      { initialProps: { enabled: false } },
    );
    expect(result.current.step).toBe(0);

    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(result.current.step).toBe(0);

    rerender({ enabled: true });
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(result.current.step).toBe(1);
  });

  it("restart() resets and re-runs while enabled", () => {
    const { result } = renderHook(() => useRevealSequence(3, 100, true));

    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(result.current.step).toBe(2);

    act(() => {
      result.current.restart();
    });
    expect(result.current.step).toBe(0);

    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(result.current.step).toBe(1);
  });

  it("jumps to totalSteps immediately when pacing is instant", () => {
    usePreferences.setState({ pacing: "instant" });
    const { result } = renderHook(() => useRevealSequence(5, 100, true));
    expect(result.current.step).toBe(5);
    expect(result.current.done).toBe(true);

    // No timers should have been queued.
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current.step).toBe(5);
  });

  it("cancels timers on unmount (no leak)", () => {
    const { result, unmount } = renderHook(() =>
      useRevealSequence(4, 100, true),
    );
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(result.current.step).toBe(1);

    unmount();
    // After unmount, advancing time must not throw and must not progress state.
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(vi.getTimerCount()).toBe(0);
  });

  it("handles totalSteps=0 by setting step to 0 and done=true immediately", () => {
    const { result } = renderHook(() => useRevealSequence(0, 100, true));
    expect(result.current.step).toBe(0);
    expect(result.current.done).toBe(true);
  });
});
