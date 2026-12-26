import { StepAction } from '../enums/StepAction';
import { StepOutcomeKind } from '../enums/StepOutcomeKind';
import { TourMode } from '../enums/TourMode';
import { fetchUpload, fileInputOf, putFile } from '../dom/upload';
import { chooseOption, selectOf } from '../dom/select';
import { chooseMenuOption } from '../dom/menuSelect';
import type { WritePolicy } from '../enums/WritePolicy';
import type { FileFetcher } from '../dom/upload';
import { centreOf, dispatchClick, isPointIn, typeValue } from '../dom/pointer';
import { substitute } from '../dom/text';
import { waitForTarget } from '../dom/waitForTarget';
import { bringIntoView } from '../dom/scrollPane';
import { guardedAct } from './guardedAct';
import type { StepRules } from './guardedAct';
import { waitsForUser } from './waitsForUser';
import type { Point, TourStep, TourTiming, TourVars } from '../types';

export interface StepRunContext {
  step: TourStep;
  mode: TourMode;
  vars: TourVars;
  timing: TourTiming;
  writePolicy: WritePolicy;
  currentRules?: () => StepRules | null;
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

function upload(context: StepRunContext, node: Element): Promise<StepOutcome> {
  let file: File | null = null;
  return guardedAct(context, node, {
    prepare: async () => {
      await context.moveCursor(centreOf(node));
      if (!context.isCancelled()) file = await fetchUpload(substitute(context.step.value ?? '', context.vars), context.fetchFile);
    },
    act: (live) => {
      const input = fileInputOf(live);
      if (input === null || file === null) return MISSING;
      putFile(input, file);
      return ready(live, false);
    },
  });
}

function select(context: StepRunContext, node: Element): Promise<StepOutcome> {
  const wanted = substitute(context.step.value ?? '', context.vars);
  return guardedAct(context, node, {
    prepare: () => context.moveCursor(centreOf(node)),
    act: async (live) => {
      context.onActed?.();
      const control = selectOf(live);
      const chosen = control === null ? await chooseMenuOption(live, wanted, context.timing.waitMs, context.isCancelled) : chooseOption(control, wanted);
      return chosen ? ready(live, true) : MISSING;
    },
  });
}

function type(context: StepRunContext, node: Element): Promise<StepOutcome> {
  return guardedAct(context, node, {
    prepare: () => (context.mode === TourMode.Guide ? Promise.resolve() : context.moveCursor(centreOf(node))),
    act: async (live) => {
      await typeValue(live, substitute(context.step.value ?? '', context.vars), context.timing.typeMs, context.isCancelled);
      if (context.isCancelled()) return CANCELLED;
      return ready(live, false);
    },
  });
}

function click(context: StepRunContext, node: Element): Promise<StepOutcome> {
  const point = centreOf(node);
  return guardedAct(context, node, {
    prepare: () => context.moveCursor(point),
    act: (live) => {
      context.onActed?.();
      dispatchClick(live, isPointIn(live, point) ? point : centreOf(live));
      return ready(live, true);
    },
  });
}

async function perform(context: StepRunContext, node: Element): Promise<StepOutcome> {
  const { step, mode } = context;
  if (waitsForUser(step)) return ready(node, false);
  if (step.action === StepAction.Type) return type(context, node);
  if (mode === TourMode.Guide) return ready(node, false);
  if (step.action === StepAction.Upload) return fileInputOf(node) === null ? MISSING : upload(context, node);
  if (step.action === StepAction.Select) return select(context, node);
  return step.action === StepAction.Click ? click(context, node) : ready(node, false);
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
