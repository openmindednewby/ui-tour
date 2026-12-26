import { StepAction } from '../enums/StepAction';
import { StepOutcomeKind } from '../enums/StepOutcomeKind';
import { TourMode } from '../enums/TourMode';
import { isForbiddenWrite } from '../dom/forbidden';
import { fileInputOf, uploadFromUrl } from '../dom/upload';
import { chooseOption, selectOf } from '../dom/select';
import { chooseMenuOption } from '../dom/menuSelect';
import { WritePolicy } from '../enums/WritePolicy';
import type { FileFetcher } from '../dom/upload';
import { isToggleControl } from '../dom/clickTarget';
import { centreOf, dispatchClick, isPointIn, typeValue } from '../dom/pointer';
import { accessibleName, substitute } from '../dom/text';
import { waitForTarget } from '../dom/waitForTarget';
import { bringIntoView } from '../dom/scrollPane';
import { waitsForUser } from './waitsForUser';
import type { Point, TourStep, TourTiming, TourVars } from '../types';

export interface StepRunContext {
  step: TourStep;
  mode: TourMode;
  vars: TourVars;
  timing: TourTiming;
  writePolicy: WritePolicy;
  fetchFile: FileFetcher;
  navigate: (route: string) => void;
  getPathname: () => string;
  isCancelled: () => boolean;
  moveCursor: (point: Point) => Promise<void>;
  onActed?: () => void;
  onTarget?: (node: Element) => void;
}

export type StepOutcome =
  | { kind: StepOutcomeKind.Ready; node: Element; clicked: boolean }
  | { kind: StepOutcomeKind.Refused; node: Element; name: string }
  | { kind: StepOutcomeKind.Skip }
  | { kind: StepOutcomeKind.Missing }
  | { kind: StepOutcomeKind.Cancelled };

const CANCELLED: StepOutcome = { kind: StepOutcomeKind.Cancelled };
const MISSING: StepOutcome = { kind: StepOutcomeKind.Missing };

function ready(node: Element, clicked: boolean): StepOutcome {
  return { kind: StepOutcomeKind.Ready, node, clicked };
}

async function liveTarget(context: StepRunContext, node: Element): Promise<Element | null> {
  if (node.isConnected) return node;
  return waitForTarget(context.step.target, context.vars, context.step.wait ?? context.timing.waitMs, context.isCancelled);
}

async function upload(context: StepRunContext, node: Element): Promise<StepOutcome> {
  const input = fileInputOf(node);
  if (input === null) return MISSING;
  await context.moveCursor(centreOf(node));
  if (context.isCancelled()) return CANCELLED;
  const done = await uploadFromUrl(input, substitute(context.step.value ?? '', context.vars), context.fetchFile);
  return done ? ready(node, false) : MISSING;
}

function maySelect({ step, writePolicy }: StepRunContext, name: string, wanted: string): boolean {
  if (writePolicy !== WritePolicy.None) return true;
  return step.readSafe === true && !isForbiddenWrite(name, writePolicy) && !isForbiddenWrite(wanted, writePolicy);
}

async function select(context: StepRunContext, node: Element): Promise<StepOutcome> {
  const name = accessibleName(node);
  const wanted = substitute(context.step.value ?? '', context.vars);
  if (!maySelect(context, name, wanted)) return { kind: StepOutcomeKind.Refused, node, name };
  const control = selectOf(node);
  await context.moveCursor(centreOf(node));
  if (context.isCancelled()) return CANCELLED;
  context.onActed?.();
  if (control !== null) return chooseOption(control, wanted) ? ready(node, true) : MISSING;
  return (await chooseMenuOption(node, wanted, context.timing.waitMs, context.isCancelled)) ? ready(node, true) : MISSING;
}

async function perform(context: StepRunContext, node: Element): Promise<StepOutcome> {
  const { step, mode } = context;
  if (waitsForUser(step)) return ready(node, false);
  const acts = mode !== TourMode.Guide;
  if (step.action === StepAction.Upload) return acts ? upload(context, node) : ready(node, false);
  if (step.action === StepAction.Select) return acts ? select(context, node) : ready(node, false);
  if (step.action === StepAction.Type) {
    if (acts) await context.moveCursor(centreOf(node));
    if (context.isCancelled()) return CANCELLED;
    await typeValue(node, substitute(step.value ?? '', context.vars), context.timing.typeMs);
    return ready(node, false);
  }
  if (step.action !== StepAction.Click || !acts) return ready(node, false);
  const name = accessibleName(node);
  if (!isToggleControl(node) && isForbiddenWrite(name, context.writePolicy, step.cleanup === true)) return { kind: StepOutcomeKind.Refused, node, name };
  const point = centreOf(node);
  await context.moveCursor(point);
  const live = await liveTarget(context, node);
  if (context.isCancelled()) return CANCELLED;
  if (live === null) return MISSING;
  context.onActed?.();
  dispatchClick(live, isPointIn(live, point) ? point : centreOf(live));
  return ready(live, true);
}

/** True when the current location is the step route; a route without a query ignores the location's query. */
export function isOnRoute(current: string, route: string): boolean {
  return route.includes('?') ? current === route : current.split('?')[0] === route;
}

export async function runStep(context: StepRunContext): Promise<StepOutcome> {
  const { step } = context;
  const route = step.route === undefined ? undefined : substitute(step.route, context.vars);
  if (route !== undefined && !isOnRoute(context.getPathname(), route)) context.navigate(route);
  const node = await waitForTarget(step.target, context.vars, step.wait ?? context.timing.waitMs, context.isCancelled);
  if (context.isCancelled()) return CANCELLED;
  if (node === null) return { kind: step.optional === true ? StepOutcomeKind.Skip : StepOutcomeKind.Missing };
  bringIntoView(node);
  context.onTarget?.(node);
  return perform(context, node);
}
