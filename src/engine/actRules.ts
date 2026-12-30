import { everyTarget } from '../dom/findTarget';
import { isForbiddenWrite } from '../dom/forbidden';
import { isButtonOrLink, isCheckable, isControl, isFocusableContainer } from '../dom/landing';
import { namesOf, ownLabel, spokenName } from '../dom/names';
import { substitute } from '../dom/text';
import { PressKey } from '../enums/PressKey';
import { StepAction } from '../enums/StepAction';
import { StepOutcomeKind } from '../enums/StepOutcomeKind';
import { WritePolicy } from '../enums/WritePolicy';
import type { TourStep } from '../types';
import type { StepOutcome, StepRunContext } from './runStep';
import { targetKey } from './targetKey';
import { waitsForUser } from './waitsForUser';

const DIALOG = 'dialog,[role="dialog"],[role="alertdialog"],[aria-modal="true"]';

export interface StepRules {
  step: TourStep;
  writePolicy: WritePolicy;
  waitingSteps: readonly TourStep[];
  strict: boolean;
}

export function rulesNow(context: StepRunContext): StepRules | null {
  if (context.currentRules !== undefined) return context.currentRules();
  return { step: context.step, writePolicy: context.writePolicy, waitingSteps: [], strict: false };
}

export function refused(node: Element): StepOutcome {
  const name = spokenName(node);
  return { kind: StepOutcomeKind.Refused, node, name: name !== '' ? name : (node.getAttribute('data-testid') ?? node.tagName.toLowerCase()) };
}

function isSameStep(a: TourStep, b: TourStep): boolean {
  return a.action === b.action && a.value === b.value && targetKey(a.target) === targetKey(b.target);
}

function touchesWaitingTarget(context: StepRunContext, rules: StepRules, node: Element): boolean {
  return rules.waitingSteps.flatMap((step) => everyTarget(step.target, context.vars)).some((target) => target.contains(node) || node.contains(target));
}

function isWrite(node: Element, { writePolicy, step }: StepRules, names: readonly string[] = namesOf(node)): boolean {
  return !isCheckable(node) && names.some((name) => isForbiddenWrite(name, writePolicy, step.cleanup === true));
}

function maySelect(context: StepRunContext, { step, writePolicy }: StepRules, node: Element): boolean {
  if (writePolicy !== WritePolicy.None) return true;
  const wanted = substitute(step.value ?? '', context.vars);
  return step.readSafe === true && ![...namesOf(node), wanted].some((name) => isForbiddenWrite(name, writePolicy));
}

function mayChange(context: StepRunContext, { step, writePolicy }: StepRules, node: Element): boolean {
  const own = isControl(node) ? namesOf(node) : [];
  const names = step.action === StepAction.PickText ? [...own, substitute(step.value ?? '', context.vars)] : own;
  if (names.some((name) => isForbiddenWrite(name, writePolicy, step.cleanup === true))) return false;
  return writePolicy !== WritePolicy.None || step.readSafe === true;
}

function ownNameBlocks(context: StepRunContext, rules: StepRules, target: Element, landing: Element): boolean {
  if (rules.step.action === StepAction.Select) return !maySelect(context, rules, target);
  if (rules.step.action === StepAction.PickText || rules.step.action === StepAction.Toggle) return !mayChange(context, rules, target);
  if (rules.step.action === StepAction.Press) return rules.step.value?.trim() === PressKey.Enter && !mayChange(context, rules, target);
  if (rules.step.action !== StepAction.Click) return false;
  if (isButtonOrLink(target) && spokenName(target) === '') return true;
  return !(isCheckable(landing) && !isControl(target)) && isWrite(target, rules);
}

function controlsAround(node: Element): Element[] {
  const around: Element[] = [];
  for (let current: Element | null = node; current !== null; current = current.parentElement) {
    if (isControl(current)) around.push(current);
    if (current instanceof HTMLLabelElement && current.control !== null) around.push(current.control);
  }
  return around;
}

function labelsOf(control: Element): Element[] {
  return Array.from(('labels' in control ? (control as HTMLInputElement).labels : null) ?? []);
}

function holdsDialogAround(control: Element, inner: Element): boolean {
  const dialog = inner.closest(DIALOG);
  return dialog !== null && dialog !== control && control.contains(dialog);
}

function isLinkedToWaitingTarget(context: StepRunContext, rules: StepRules, control: Element, inner: Element): boolean {
  const isOnlyAround = control.contains(inner) && (isFocusableContainer(control) || holdsDialogAround(control, inner));
  return [...(isOnlyAround ? [] : [control]), ...labelsOf(control)].some((node) => touchesWaitingTarget(context, rules, node));
}

function outerControlBlocks(control: Element, inner: Element, rules: StepRules): boolean {
  const holdsDialog = holdsDialogAround(control, inner);
  const names = isFocusableContainer(control) ? [ownLabel(control)] : namesOf(control, (part) => holdsDialog && part.matches(DIALOG));
  if (isWrite(control, rules, names)) return true;
  return isButtonOrLink(control) && !holdsDialog && spokenName(control) === '';
}

/** The element that forbids the act on `landing`, a part of `target`, by the rules of this moment; else null. */
export function blockerOf(context: StepRunContext, target: Element, landing: Element = target): Element | null {
  const rules = rulesNow(context);
  if (rules === null || waitsForUser(rules.step) || !isSameStep(rules.step, context.step)) return target;
  if (touchesWaitingTarget(context, rules, target) || touchesWaitingTarget(context, rules, landing)) return landing;
  if (ownNameBlocks(context, rules, target, landing)) return target;
  const around = new Set([...controlsAround(landing), ...controlsAround(target)]);
  const linked = Array.from(around).find((control) => isLinkedToWaitingTarget(context, rules, control, landing));
  if (linked !== undefined) return linked;
  around.delete(target);
  return Array.from(around).find((control) => outerControlBlocks(control, landing, rules)) ?? null;
}

/** True when the step names the option by its label, or no reading of the label is a forbidden write. */
export function mayPick(context: StepRunContext, option: Element, wanted: string): boolean {
  const rules = rulesNow(context);
  if (rules === null || touchesWaitingTarget(context, rules, option)) return false;
  return namesOf(option).some((label) => label.toLowerCase() === wanted.trim().toLowerCase()) || !isWrite(option, rules);
}
