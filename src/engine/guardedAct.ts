import { tellLeftControl } from '../dom/leftControl';
import { isCovered, landingOf } from '../dom/landing';
import { namesOf, withoutCount } from '../dom/names';
import { centreOf, dispatchClick, isPointIn } from '../dom/pointer';
import { sleep, waitForTarget } from '../dom/waitForTarget';
import { StepOutcomeKind } from '../enums/StepOutcomeKind';
import type { Point } from '../types';
import { blockerOf, refused, rulesNow } from './actRules';
import type { StepOutcome, StepRunContext } from './runStep';

const COUNTED_ENTRY = '[role="tab"],[role="menuitem"],[role="menuitemcheckbox"],[role="menuitemradio"]';

const COVER_POLL_MS = 50;

export interface GuardedAct {
  pressAt?: Point;
  prepare: () => Promise<void>;
  act: (live: Element) => StepOutcome | Promise<StepOutcome>;
}

function isStrict(context: StepRunContext): boolean {
  return rulesNow(context)?.strict !== false;
}

function sameName(before: readonly string[], node: Element, live: Element, strict: boolean): boolean {
  const now = namesOf(live);
  if (before.join('|') === now.join('|')) return true;
  if (node !== live) return false;
  if (!strict) return true;
  const plain = (names: readonly string[]): string => names.map((name) => withoutCount(name, live.matches(COUNTED_ENTRY))).join('|');
  return plain(before) === plain(now);
}

/** Where to press `node`: at `point`, or in its middle when it has moved away from there. */
export function pressPoint(node: Element, point: Point): Point {
  return isPointIn(node, point) ? point : centreOf(node);
}

/** Waits until nothing lies over `node`, at most the wait of the step; time in a pause does not count. */
export async function waitUntilUncovered(context: StepRunContext, node: Element, point: Point): Promise<void> {
  if (!isStrict(context)) return;
  const waitMs = context.step.wait ?? context.timing.waitMs;
  for (let waited = 0; ; waited += COVER_POLL_MS) {
    await context.whileHeld?.();
    if (context.isCancelled() || waited >= waitMs || !isCovered(node, pressPoint(node, point))) return;
    await sleep(COVER_POLL_MS);
  }
}

/** Lets a dialog field the person left for the caption save first, and the page draw the result. */
export async function settleLeftControl(context: StepRunContext, next: Element): Promise<void> {
  if (!context.isCancelled() && tellLeftControl(next)) await sleep(0);
}

async function liveTarget(context: StepRunContext, node: Element): Promise<Element | null> {
  if (node.isConnected) return node;
  return waitForTarget(context.step.target, context.vars, context.step.wait ?? context.timing.waitMs, context.isCancelled);
}

/** Runs `act` on the live target only when every rule holds before `prepare` and again right before `act`. */
export async function guardedAct(context: StepRunContext, node: Element, { prepare, act, pressAt }: GuardedAct): Promise<StepOutcome> {
  const early = blockerOf(context, node);
  if (early !== null) return refused(early);
  const names = namesOf(node);
  await prepare();
  if (pressAt !== undefined) await waitUntilUncovered(context, node, pressAt);
  await settleLeftControl(context, node);
  const live = await liveTarget(context, node);
  if (context.isCancelled()) return { kind: StepOutcomeKind.Cancelled };
  if (live === null) return { kind: StepOutcomeKind.Missing };
  const blocker = blockerOf(context, live);
  if (blocker !== null) return refused(blocker);
  return sameName(names, node, live, isStrict(context)) ? act(live) : refused(live);
}

/** Clicks `target` at `point`, judged again before each event of the click; returns what is in the way, else null. */
export function guardedPress(context: StepRunContext, target: Element, point: Point): Element | null {
  const strict = isStrict(context);
  const names = namesOf(target);
  const { node, blocker } = landingOf(target, point, !strict);
  if (node === null) return blocker ?? target;
  const blockedNow = (): Element | null => blockerOf(context, target, node);
  const first = blockedNow();
  if (first !== null) return first;
  context.onActed?.();
  return dispatchClick(node, point, () => !context.isCancelled() && blockedNow() === null && sameName(names, target, target, strict)) ? null : target;
}
