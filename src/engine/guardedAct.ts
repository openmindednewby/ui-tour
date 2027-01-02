import { tellLeftControl } from '../dom/leftControl';
import { findTarget } from '../dom/findTarget';
import { askCaptionAway } from '../dom/captionAway';
import { isCursorAt } from '../dom/cursorGate';
import { coverOf, isCovered, landingOf, overlayAt } from '../dom/landing';
import { namesOf, withoutCount } from '../dom/names';
import { centreOf, dispatchClick, isPointIn, rectOf } from '../dom/pointer';
import { sleep } from '../dom/waitForTarget';
import { StepOutcomeKind } from '../enums/StepOutcomeKind';
import type { Point } from '../types';
import { blockerOf, refused, rulesNow } from './actRules';
import type { StepOutcome, StepRunContext } from './runStep';

const COUNTED_ENTRY = '[role="tab"],[role="menuitem"],[role="menuitemcheckbox"],[role="menuitemradio"]';

const PAGE_POLL_MS = 50;
const CAPTION_AWAY_MS = 600;
const TOUR_LAYER = '[data-tour-overlay]';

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

function isInTheWay(node: Element, pressAt?: Point): boolean {
  return pressAt !== undefined && isCovered(node, pressPoint(node, pressAt));
}

async function settleLeftControl(next: Element): Promise<boolean> {
  if (!tellLeftControl(next)) return false;
  await sleep(0);
  return true;
}

async function timePolling(): Promise<number> {
  const from = performance.now();
  await sleep(PAGE_POLL_MS);
  return performance.now() - from;
}

/** Waits, at most the step's wait, until `find` gives a node, no pause holds, nothing covers it and a left field has saved. */
export async function waitForPage(context: StepRunContext, find: () => Element | null, pressAt?: Point): Promise<Element | null> {
  const waitMs = context.step.wait ?? context.timing.waitMs;
  let waited = 0;
  for (;;) {
    await context.whileHeld?.();
    if (context.isCancelled()) return null;
    const node = find();
    const isReady = node !== null && !isInTheWay(node, pressAt);
    if (!isReady && waited < waitMs) waited += await timePolling();
    else if (node === null || !(await settleLeftControl(node))) return node;
  }
}

function finderOf(context: StepRunContext, first: Element): () => Element | null {
  let known = first;
  return () => {
    if (known.isConnected) return known;
    const next = findTarget(context.step.target, context.vars);
    known = next ?? known;
    return next;
  };
}

/** Runs `act` on the live target only when every rule holds before `prepare` and again right before `act`. */
export async function guardedAct(context: StepRunContext, node: Element, { prepare, act, pressAt }: GuardedAct): Promise<StepOutcome> {
  const early = blockerOf(context, node);
  if (early !== null) return refused(early);
  const names = namesOf(node);
  await prepare();
  const live = await waitForPage(context, finderOf(context, node), pressAt);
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
  const { node, blocker } = landingOf(target, point);
  if (node === null) return blocker ?? target;
  const blockedNow = (): Element | null => blockerOf(context, target, node);
  const first = blockedNow();
  if (first !== null) return first;
  context.onActed?.();
  return dispatchClick(node, point, () => !context.isCancelled() && blockedNow() === null && sameName(names, target, target, strict)) ? null : target;
}

function isTourLayer(node: Element | null): boolean {
  return node !== null && node.closest(TOUR_LAYER) !== null;
}

async function waitCaptionAway(context: StepRunContext, target: Element, point: Point): Promise<void> {
  askCaptionAway(rectOf(target));
  const deadline = performance.now() + CAPTION_AWAY_MS;
  while (overlayAt(point) !== null && performance.now() < deadline && !context.isCancelled()) await sleep(PAGE_POLL_MS);
}

/** Moves the cursor to `point` unless it is there, then clicks; when the tour's own caption is on the point it asks it off once, else refuses; returns what is in the way, else null. */
export async function pressWithCursor(context: StepRunContext, target: Element, point: Point): Promise<Element | null> {
  if (!isCursorAt(point)) await context.moveCursor(point);
  if (context.isCancelled()) return target;
  const blocked = guardedPress(context, target, point);
  if (!isTourLayer(blocked)) return blocked;
  await waitCaptionAway(context, target, point);
  return context.isCancelled() ? target : guardedPress(context, target, point);
}

/** What covers `target` at `point` after the tour's own caption is asked off it once; null when `target` is topmost there. */
export async function coverAfterCaption(context: StepRunContext, target: Element, point: Point): Promise<Element | null> {
  const cover = coverOf(target, point);
  if (!isTourLayer(cover)) return cover;
  await waitCaptionAway(context, target, point);
  return context.isCancelled() ? target : coverOf(target, point);
}
