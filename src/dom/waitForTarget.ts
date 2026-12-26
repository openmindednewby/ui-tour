import type { StepTarget, TourVars } from '../types';
import { findTarget } from './findTarget';

const POLL_MS = 200;
const HOLD_POLL_MS = 50;

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Resolves once `holds` returns false; at once when it already does. */
export async function waitWhile(holds: () => boolean): Promise<void> {
  while (holds()) await sleep(HOLD_POLL_MS);
}

export async function waitForTarget(
  target: StepTarget,
  vars: TourVars,
  timeoutMs: number,
  isCancelled: () => boolean,
): Promise<Element | null> {
  const deadline = performance.now() + timeoutMs;
  for (;;) {
    const node = findTarget(target, vars);
    const remaining = deadline - performance.now();
    if (node !== null || isCancelled() || remaining <= 0) return node;
    await sleep(Math.min(POLL_MS, remaining));
  }
}
