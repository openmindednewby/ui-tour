import { isToggleControl } from '../dom/clickTarget';
import { isForbiddenWrite } from '../dom/forbidden';
import { accessibleName, fieldLabel, substitute } from '../dom/text';
import { waitForTarget } from '../dom/waitForTarget';
import { StepAction } from '../enums/StepAction';
import { StepOutcomeKind } from '../enums/StepOutcomeKind';
import { WritePolicy } from '../enums/WritePolicy';
import type { StepTarget, TourStep } from '../types';
import type { StepOutcome, StepRunContext } from './runStep';
import { waitsForUser } from './waitsForUser';

export interface StepRules {
  step: TourStep;
  writePolicy: WritePolicy;
}

export interface GuardedAct {
  prepare: () => Promise<void>;
  act: (live: Element) => StepOutcome | Promise<StepOutcome>;
}

function refused(node: Element): StepOutcome {
  return { kind: StepOutcomeKind.Refused, node, name: accessibleName(node) };
}

function targetKey(target: StepTarget): string {
  if (typeof target === 'string') return target;
  return [target.role, String(target.name), target.nth, target.exact, target.within].join('|');
}

function isSameStep(a: TourStep, b: TourStep): boolean {
  return a.action === b.action && a.value === b.value && targetKey(a.target) === targetKey(b.target);
}

function nameOf(node: Element): string {
  return `${accessibleName(node)}|${fieldLabel(node)}`;
}

function maySelect(context: StepRunContext, { step, writePolicy }: StepRules, name: string): boolean {
  if (writePolicy !== WritePolicy.None) return true;
  const wanted = substitute(step.value ?? '', context.vars);
  return step.readSafe === true && !isForbiddenWrite(name, writePolicy) && !isForbiddenWrite(wanted, writePolicy);
}

function mayAct(context: StepRunContext, node: Element): boolean {
  const rules = context.currentRules === undefined ? { step: context.step, writePolicy: context.writePolicy } : context.currentRules();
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
