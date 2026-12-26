import { tourFailure, TourRunFailure } from './TourRunFailure';
import type { PlayToursOptions, TourPage, TourRunResult } from './types';

const START_PREFIX = 'tour-start-';
const AUTO_SUFFIX = '-auto';
const AUTO_BUTTONS = `[data-testid^="${START_PREFIX}"][data-testid$="${AUTO_SUFFIX}"]`;
const CLOSED_GROUPS = '[data-testid^="tour-group-"][aria-expanded="false"]';
const PICKER = '[data-testid="tour-picker"]';
const CAPTION = '[data-testid="tour-caption"]';
const SKIP = '[data-testid="tour-skip"]';
const RUN_STATE = '[data-testid="tour-run-state"]';
const FAILED_PREFIX = 'failed';
const REFUSED_REASON = 'refused';
const GONE_POLLS = 2;
const DEFAULT_STEP_TIMEOUT_MS = 30000;
const DEFAULT_POLL_MS = 250;
const READ_TIMEOUT_MS = 250;
const DEFAULT_MAX_SKIPPED_RATIO = 0.25;
const PERCENT = 100;

interface RunState {
  seen: boolean;
  step: number;
  steps: number;
  skipped: number;
  sinceChangeMs: number;
  gonePolls: number;
  actedStep: number;
}

async function expandGroups(page: TourPage): Promise<void> {
  const closed = page.locator(CLOSED_GROUPS);
  let remaining = await closed.count();
  while (remaining > 0) {
    await closed.first().click();
    const next = await closed.count();
    if (next >= remaining) return;
    remaining = next;
  }
}

async function showPicker(page: TourPage, options: PlayToursOptions): Promise<void> {
  if ((await page.locator(PICKER).count()) === 0) {
    if (options.openPicker !== undefined) await options.openPicker(page);
    else await page.keyboard.press('F2');
  }
  await expandGroups(page);
}

async function listTourIds(page: TourPage): Promise<string[]> {
  const buttons = page.locator(AUTO_BUTTONS);
  const total = await buttons.count();
  const ids: string[] = [];
  for (let index = 0; index < total; index += 1) {
    const testId = (await buttons.nth(index).getAttribute('data-testid')) ?? '';
    ids.push(testId.slice(START_PREFIX.length, testId.length - AUTO_SUFFIX.length));
  }
  return ids;
}

function result(tourId: string, state: RunState, reason?: TourRunFailure): TourRunResult {
  if (reason === undefined) return { tourId, passed: true, step: state.step, steps: state.steps, skipped: state.skipped };
  return { tourId, passed: false, step: state.step, steps: state.steps, skipped: state.skipped, reason, message: tourFailure(tourId, state.step, state.steps, reason) };
}

/** Reads a numeric caption attribute; null when the caption unmounted between the count and the read. */
async function readNumber(page: TourPage, name: string): Promise<number | null> {
  const value = await readAttribute(page, CAPTION, name);
  return value === null ? null : Number(value);
}

async function readAttribute(page: TourPage, selector: string, name: string): Promise<string | null> {
  try {
    return await page.locator(selector).first().getAttribute(name, { timeout: READ_TIMEOUT_MS });
  } catch {
    return null;
  }
}

/** Reads the run-state marker; a failed Auto run stops on its step, so it is reported at once. */
async function readRunFailure(page: TourPage): Promise<TourRunFailure | null> {
  const state = await readAttribute(page, RUN_STATE, 'data-tour-run-state');
  if (state === null || !state.startsWith(FAILED_PREFIX)) return null;
  const reason = await readAttribute(page, RUN_STATE, 'data-tour-run-reason');
  return reason === REFUSED_REASON ? TourRunFailure.WriteRefused : TourRunFailure.TargetMissing;
}

async function waitsInVain(page: TourPage, tourId: string, state: RunState, { onWaiting }: PlayToursOptions): Promise<boolean> {
  if ((await readAttribute(page, CAPTION, 'data-tour-waiting')) !== 'true') return false;
  if (onWaiting === undefined) return true;
  if (state.actedStep === state.step) return false;
  state.actedStep = state.step;
  state.sinceChangeMs = 0;
  await onWaiting(page, { tourId, step: state.step });
  return false;
}

async function observe(page: TourPage, tourId: string, state: RunState, options: PlayToursOptions): Promise<TourRunResult | null> {
  const timeoutMs = options.stepTimeoutMs ?? DEFAULT_STEP_TIMEOUT_MS;
  const caption = page.locator(CAPTION);
  if ((await caption.count()) === 0) {
    if (!state.seen) return state.sinceChangeMs >= timeoutMs ? result(tourId, state, TourRunFailure.NeverStarted) : null;
    state.gonePolls += 1;
    if (state.gonePolls < GONE_POLLS) return null;
    return state.step === state.steps ? result(tourId, state) : result(tourId, state, TourRunFailure.ClosedEarly);
  }
  state.gonePolls = 0;
  const step = await readNumber(page, 'data-tour-step');
  const steps = await readNumber(page, 'data-tour-steps');
  if (step === null || steps === null) return null;
  state.steps = steps;
  state.skipped = (await readNumber(page, 'data-tour-skipped')) ?? state.skipped;
  if (!state.seen || step !== state.step) {
    state.seen = true;
    state.step = step;
    state.sinceChangeMs = 0;
  }
  const failure = await readRunFailure(page);
  if (failure !== null) return result(tourId, state, failure);
  if ((await page.locator(SKIP).count()) > 0) return result(tourId, state, TourRunFailure.TargetMissing);
  if (await waitsInVain(page, tourId, state, options)) return result(tourId, state, TourRunFailure.WaitingForUser);
  return state.sinceChangeMs >= timeoutMs ? result(tourId, state, TourRunFailure.Stuck) : null;
}

async function playOne(page: TourPage, tourId: string, options: PlayToursOptions): Promise<TourRunResult> {
  const pollMs = options.pollMs ?? DEFAULT_POLL_MS;
  await showPicker(page, options);
  await page.locator(`[data-testid="${START_PREFIX}${tourId}${AUTO_SUFFIX}"]`).click();
  const state: RunState = { seen: false, step: 0, steps: 0, skipped: 0, sinceChangeMs: 0, gonePolls: 0, actedStep: 0 };
  for (;;) {
    const outcome = await observe(page, tourId, state, options);
    if (outcome !== null) return outcome;
    await page.waitForTimeout(pollMs);
    state.sinceChangeMs += pollMs;
  }
}

function skippedFailure(run: TourRunResult, maxRatio: number): string {
  return `tour ${run.tourId}: skipped ${run.skipped} of ${run.steps} steps (max ${Math.round(maxRatio * PERCENT)}%)`;
}

/** Plays every tour in the picker (or `ids`) in Auto mode, one after another, and reports how far each got. */
export async function playAllToursInAuto(page: TourPage, options: PlayToursOptions = {}): Promise<TourRunResult[]> {
  await showPicker(page, options);
  const ids = options.ids ?? (await listTourIds(page));
  const results: TourRunResult[] = [];
  for (const id of ids) results.push(await playOne(page, id, options));
  return results;
}

/** One-line spec body: plays every tour in Auto and throws `tour <id> step <n>/<m>: <reason>` for each failure. */
export async function expectAllToursPlay(page: TourPage, options: PlayToursOptions = {}): Promise<void> {
  await showPicker(page, options);
  const listed = await listTourIds(page);
  if (listed.length === 0) throw new Error('No tours found in the picker: was the app mounted before the picker opened?');
  const missing = (options.ids ?? []).filter((id) => !listed.includes(id));
  if (missing.length > 0) throw new Error(`Tours not in the picker: ${missing.join(', ')}`);
  const maxRatio = options.maxSkippedRatio ?? DEFAULT_MAX_SKIPPED_RATIO;
  const runs = await playAllToursInAuto(page, options);
  const failures = runs.filter((run) => !run.passed).map((run) => run.message ?? run.tourId);
  failures.push(...runs.filter((run) => run.passed && run.skipped > maxRatio * run.steps).map((run) => skippedFailure(run, maxRatio)));
  if (failures.length > 0) throw new Error(`Tours failed in Auto:\n${failures.join('\n')}`);
}
