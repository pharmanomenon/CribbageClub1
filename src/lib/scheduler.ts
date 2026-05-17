/**
 * The single sanctioned owner of raw setTimeout/setInterval outside of
 * explicitly-reviewed hooks. (CLAUDE.md INV-9)
 *
 * Returns a cancel token; callers hold and cancel them. Never leak a timer.
 */

export type CancelToken = { cancel: () => void };

/* eslint-disable no-restricted-syntax */

export function schedule(fn: () => void, ms: number): CancelToken {
  const id = setTimeout(fn, ms);
  return {
    cancel: () => clearTimeout(id),
  };
}

export function scheduleInterval(fn: () => void, ms: number): CancelToken {
  const id = setInterval(fn, ms);
  return {
    cancel: () => clearInterval(id),
  };
}

/* eslint-enable no-restricted-syntax */
