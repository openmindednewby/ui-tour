import { StepAction } from '../enums/StepAction';
import { StepOutcomeKind } from '../enums/StepOutcomeKind';
import { TourMode } from '../enums/TourMode';
import { fetchUpload, fileInputOf, putFile } from '../dom/upload';
import { optionOf, selectOf } from '../dom/select';
import { cursorArrived, cursorGone } from '../dom/cursorGate';
import { chooseMenuOption } from '../dom/menuSelect';
import type { WritePolicy } from '../enums/WritePolicy';
import type { FileFetcher } from '../dom/upload';
import { centreOf, typeValue } from '../dom/pointer';
import { substitute } from '../dom/text';
import { waitForTarget } from '../dom/waitForTarget';
import { bringIntoView } from '../dom/scrollPane';
import { blockerOf, mayPick, refused } from './actRules';
import type { StepRules } from './actRules';
import { coverAfterCaption, guardedAct, pressPoint, pressWithCursor, waitForPage } from './guardedAct';
import { waitsForUser } from './waitsForUser';
import { pickText, toggle } from './pickAndToggle';
import { press } from './pressStep';
import { readRemembered } from './remember';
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
  whileHeld?: () => Promise<void>;
  moveCursor: (point: Point) => Promise<void>;
  onActed?: () => void;
  onTarget?: (node: Element) => void;
  onRemember?: (name: string, value: string) => void;
  remembered?: TourVars;
  hostVars?: TourVars;
}

/** Variables for an address: host vars as given, remembered values URI-encoded; a host var always wins. */
export function addressVars(context: Pick<StepRunContext, 'vars' | 'remembered' | 'hostVars'>): TourVars {
  const encoded = Object.fromEntries(Object.entries(context.remembered ?? {}).map(([key, value]) => [key, value === undefined ? undefined : encodeURIComponent(value)]));
  return { ...encoded, ...(context.hostVars ?? context.vars) };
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
      if (!context.isCancelled()) file = await fetchUpload(substitute(context.step.value ?? '', addressVars(context)), context.fetchFile);
    },
    act: (live) => {
      const input = fileInputOf(live);
      if (input === null || file === null) return MISSING;
      const blocker = blockerOf(context, live, input);
      if (blocker !== null) return refused(blocker);
      putFile(input, file);
      return ready(live, false);
    },
  });
}

async function pickInMenu(context: StepRunContext, live: Element, wanted: string): Promise<StepOutcome> {
  const blocks: Element[] = [];
  const press = async (control: Element): Promise<boolean> => {
    const allowed = blockerOf(context, live) === null && mayPick(context, control, wanted);
    const blocked = allowed ? await pressWithCursor(context, control, centreOf(control)) : control;
    if (blocked !== null) blocks.push(blocked);
    return blocked === null;
  };
  const settle = async (option: Element): Promise<void> => {
    await waitForPage(context, () => option, centreOf(option));
  };
  const picked = await chooseMenuOption(live, { settle, wanted, waitMs: context.timing.waitMs, isCancelled: context.isCancelled, press });
  if (blocks[0] !== undefined) return refused(blocks[0]);
  return picked ? ready(live, true) : MISSING;
}

function pickInSelect(context: StepRunContext, live: Element, control: HTMLSelectElement, wanted: string): StepOutcome {
  const option = optionOf(control, wanted);
  if (option === null) return MISSING;
  const blocker = mayPick(context, option, wanted) ? blockerOf(context, live, control) : option;
  if (blocker !== null) return refused(blocker);
  return refused(control);
}

function select(context: StepRunContext, node: Element): Promise<StepOutcome> {
  const wanted = substitute(context.step.value ?? '', context.vars);
  return guardedAct(context, node, {
    pressAt: selectOf(node) === null ? centreOf(node) : undefined,
    prepare: () => context.moveCursor(centreOf(node)),
    act: (live) => {
      const control = selectOf(live);
      return control === null ? pickInMenu(context, live, wanted) : pickInSelect(context, live, control, wanted);
    },
  });
}

function type(context: StepRunContext, node: Element): Promise<StepOutcome> {
  const point = centreOf(node);
  return guardedAct(context, node, {
    pressAt: point,
    prepare: () => context.moveCursor(point),
    act: async (live) => {
      const cover = await coverAfterCaption(context, live, pressPoint(live, point));
      if (cover !== null) return refused(cover);
      const mayGoOn = (): boolean => !context.isCancelled() && live.isConnected && blockerOf(context, live) === null;
      const done = await typeValue(live, substitute(context.step.value ?? '', context.vars), context.timing.typeMs, mayGoOn);
      if (context.isCancelled()) return CANCELLED;
      return done ? ready(live, false) : refused(blockerOf(context, live) ?? live);
    },
  });
}

function click(context: StepRunContext, node: Element): Promise<StepOutcome> {
  const point = centreOf(node);
  return guardedAct(context, node, {
    pressAt: point,
    prepare: () => context.moveCursor(point),
    act: async (live) => {
      const blocked = await pressWithCursor(context, live, pressPoint(live, point));
      return blocked === null ? ready(live, true) : refused(blocked);
    },
  });
}

function remember(context: StepRunContext, node: Element): StepOutcome {
  const value = readRemembered(node, context.step);
  const name = context.step.remember ?? '';
  if (value === null || name === '') return MISSING;
  context.onRemember?.(name, value);
  return ready(node, false);
}

async function perform(context: StepRunContext, node: Element): Promise<StepOutcome> {
  const { step, mode } = context;
  if (waitsForUser(step)) return ready(node, false);
  if (step.action === StepAction.Remember) return remember(context, node);
  if (step.action === StepAction.Type) return type(context, node);
  if (mode === TourMode.Guide) return ready(node, false);
  if (step.action === StepAction.Upload) return fileInputOf(node) === null ? MISSING : upload(context, node);
  if (step.action === StepAction.Select) return select(context, node);
  if (step.action === StepAction.PickText) return pickText(context, node);
  if (step.action === StepAction.Toggle) return toggle(context, node);
  if (step.action === StepAction.Press) return press(context, node);
  return step.action === StepAction.Click ? click(context, node) : ready(node, false);
}

function withoutEndSlash(address: string): string {
  return address.replace(/(.)\/(?=\?|$)/, '$1');
}

/** True when the location is the step route; an end slash never counts, nor a query the route does not name. */
export function isOnRoute(current: string, route: string): boolean {
  const address = route.includes('?') ? current : current.split('?')[0] ?? '';
  return withoutEndSlash(address) === withoutEndSlash(route);
}

function withCursorGate(context: StepRunContext): StepRunContext {
  const moveCursor = async (point: Point): Promise<void> => {
    cursorGone();
    await context.moveCursor(point);
    if (!context.isCancelled()) cursorArrived(point);
  };
  return { ...context, moveCursor };
}

export async function runStep(context: StepRunContext): Promise<StepOutcome> {
  cursorGone();
  const { step } = context;
  const route = step.route === undefined ? undefined : substitute(step.route, addressVars(context));
  if (route !== undefined && !isOnRoute(context.getPathname(), route)) context.navigate(route);
  const node = await waitForTarget(step.target, context.vars, step.wait ?? context.timing.waitMs, context.isCancelled);
  if (context.isCancelled()) return CANCELLED;
  if (node === null) return { kind: step.optional === true ? StepOutcomeKind.Skip : StepOutcomeKind.Missing };
  bringIntoView(node);
  context.onTarget?.(node);
  return perform(withCursorGate(context), node);
}
