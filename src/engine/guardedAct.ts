import { isCheckable, isToggleControl } from '../dom/clickTarget';
import { isForbiddenWrite } from '../dom/forbidden';
import { accessibleName, controlName, escapeQuotes, fieldLabel, matchesName, normalise, substitute, withoutCount } from '../dom/text';
import { waitForTarget } from '../dom/waitForTarget';
import { TargetRole } from '../enums/TargetRole';
import { StepAction } from '../enums/StepAction';
import { StepOutcomeKind } from '../enums/StepOutcomeKind';
import { WritePolicy } from '../enums/WritePolicy';
import type { StepTarget, TourStep } from '../types';
import type { StepOutcome, StepRunContext } from './runStep';
import { waitsForUser } from './waitsForUser';

export interface StepRules {
  step: TourStep;
  writePolicy: WritePolicy;
  waitingSteps?: readonly TourStep[];
}

export interface GuardedAct {
  prepare: () => Promise<void>;
  act: (live: Element) => StepOutcome | Promise<StepOutcome>;
}

export function refused(node: Element): StepOutcome {
  return { kind: StepOutcomeKind.Refused, node, name: controlName(node) };
}

function targetKey(target: StepTarget): string {
  if (typeof target === 'string') return target;
  return [target.role, String(target.name), target.nth, target.exact, target.within].join('|');
}

function isSameStep(a: TourStep, b: TourStep): boolean {
  return a.action === b.action && a.value === b.value && targetKey(a.target) === targetKey(b.target);
}

function nameOf(node: Element): string {
  return `${withoutCount(accessibleName(node))}|${withoutCount(fieldLabel(node))}`;
}

function maySelect(context: StepRunContext, { step, writePolicy }: StepRules, name: string): boolean {
  if (writePolicy !== WritePolicy.None) return true;
  const wanted = substitute(step.value ?? '', context.vars);
  return step.readSafe === true && !isForbiddenWrite(name, writePolicy) && !isForbiddenWrite(wanted, writePolicy);
}

function rulesNow(context: StepRunContext): StepRules | null {
  return context.currentRules === undefined ? { step: context.step, writePolicy: context.writePolicy } : context.currentRules();
}

function isTargetOf(context: StepRunContext, control: Element, { target }: TourStep): boolean {
  if (typeof target === 'string') return control.closest(`[data-testid="${escapeQuotes(target)}"]`) !== null;
  const want = typeof target.name === 'string' ? substitute(target.name, context.vars) : target.name;
  return matchesName(controlName(control), want, target.role === TargetRole.Text ? false : target.exact);
}

/** True when a click may land on `control`, one that is not the step's own target. */
export function mayPress(context: StepRunContext, control: Element): boolean {
  const rules = rulesNow(context);
  if (rules === null || rules.waitingSteps?.some((step) => isTargetOf(context, control, step)) === true) return false;
  return isCheckable(control) || !isForbiddenWrite(controlName(control), rules.writePolicy, rules.step.cleanup === true);
}

/** True when the option may be picked: the step names it by its label, or the label is no forbidden write. */
export function mayPick(context: StepRunContext, option: Element, wanted: string): boolean {
  const isNamed = normalise(option.textContent).toLowerCase() === normalise(wanted).toLowerCase();
  return isNamed || mayPress(context, option);
}

export function mayAct(context: StepRunContext, node: Element): boolean {
  const rules = rulesNow(context);
  if (rules === null || waitsForUser(rules.step) || !isSameStep(rules.step, context.step)) return false;
  const name = accessibleName(node);
  if (rules.step.action === StepAction.Select) return maySelect(context, rules, name);
  if (rules.step.action !== StepAction.Click) return true;
  return isToggleControl(node) || !isForbiddenWrite(name, rules.writePolicy, rules.step.cleanup === true);
}

async function liveTarget(context: StepRunContext, node: Element): Promise<Element | null> {
  if (node.isConnected) return node;
  return waitForTarget(context.step.target, context.vars, context.step.wait ?? context.timing.waitMs, context.isCancelled);
}

/** Runs `act` on the live target only when every condition holds before `prepare` and again right before `act`. */
export async function guardedAct(context: StepRunContext, node: Element, { prepare, act }: GuardedAct): Promise<StepOutcome> {
  if (!mayAct(context, node)) return refused(node);
  const name = nameOf(node);
  await prepare();
  const live = await liveTarget(context, node);
  if (context.isCancelled()) return { kind: StepOutcomeKind.Cancelled };
  if (live === null) return { kind: StepOutcomeKind.Missing };
  return mayAct(context, live) && nameOf(live) === name ? act(live) : refused(live);
}
