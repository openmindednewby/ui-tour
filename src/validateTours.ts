import { targetKey } from './engine/targetKey';
import { waitsForUser } from './engine/waitsForUser';
import { StepAction } from './enums/StepAction';
import { ToggleState } from './enums/ToggleState';
import { pressKeyOf } from './dom/pressKey';
import type { StepTarget, Tour, TourStep } from './types';

export interface TourValidation {
  valid: boolean;
  errors: string[];
}

function hasTarget(target: StepTarget | undefined | null): boolean {
  if (typeof target === 'string') return target.trim() !== '';
  if (target === undefined || target === null) return false;
  return typeof target.name === 'string' ? target.name.trim() !== '' : target.name instanceof RegExp;
}

const STEP_KEY_LIST: Readonly<Record<keyof TourStep, true>> = {
  route: true, target: true, text: true, action: true, value: true, optional: true, wait: true, creates: true, cleanup: true, readSafe: true, waitForUser: true, ignoreCase: true, remember: true, pattern: true,
};
const STEP_KEYS: ReadonlySet<string> = new Set(Object.keys(STEP_KEY_LIST));
const USER_ACTIONS: readonly StepAction[] = [StepAction.Click, StepAction.Type, StepAction.Upload, StepAction.Select];

function waitErrors(where: string, step: TourStep): string[] {
  if (step.waitForUser === undefined) return [];
  if (typeof step.waitForUser !== 'boolean') return [`${where}: waitForUser must be true or false`];
  return step.waitForUser && !USER_ACTIONS.includes(step.action) ? [`${where}: waitForUser needs a click, type, upload or select action`] : [];
}

function sharedTargetErrors(tourId: string, steps: readonly TourStep[]): string[] {
  return steps.flatMap((step, index) => {
    if (waitsForUser(step) || step.action === StepAction.None || !hasTarget(step.target)) return [];
    const waiting = steps.findIndex((other) => waitsForUser(other) && hasTarget(other.target) && targetKey(other.target) === targetKey(step.target));
    return waiting < 0 ? [] : [`tour ${tourId} step ${index + 1}: acts on the target of the waiting step ${waiting + 1}, so it is always refused`];
  });
}

const TOGGLE_VALUES: readonly string[] = [ToggleState.On, ToggleState.Off];

function pickToggleErrors(where: string, step: TourStep, needsValue: boolean): string[] {
  const errors: string[] = [];
  if (needsValue && step.action === StepAction.PickText && (step.value ?? '').trim() === '') errors.push(`${where}: pickText step needs the item text`);
  if (needsValue && step.action === StepAction.Toggle && !TOGGLE_VALUES.includes((step.value ?? '').trim().toLowerCase())) errors.push(`${where}: toggle step needs value "on" or "off"`);
  if (needsValue && step.action === StepAction.Press && pressKeyOf(step.value) === null) errors.push(`${where}: press step needs value "Escape", "Enter" or "Tab"`);
  if (step.ignoreCase !== undefined && step.action !== StepAction.PickText) errors.push(`${where}: ignoreCase is only for a pickText step`);
  return errors;
}

const VARIABLE_NAME = /^\w+$/;

function isPattern(source: string): boolean {
  try {
    return typeof new RegExp(source).source === 'string';
  } catch {
    return false;
  }
}

function rememberErrors(where: string, step: TourStep): string[] {
  const errors: string[] = [];
  const isRemember = step.action === StepAction.Remember;
  if (isRemember && !VARIABLE_NAME.test(step.remember ?? '')) errors.push(`${where}: remember step needs a variable name of letters, digits or _`);
  if (!isRemember && (step.remember !== undefined || step.pattern !== undefined)) errors.push(`${where}: remember and pattern are only for a remember step`);
  if (isRemember && step.pattern !== undefined && !isPattern(step.pattern)) errors.push(`${where}: pattern is not a valid regular expression`);
  return errors;
}

function stepErrors(tourId: string, index: number, step: TourStep): string[] {
  const where = `tour ${tourId} step ${index + 1}`;
  const errors: string[] = [];
  const needsValue = !waitsForUser(step);
  if (!hasTarget(step.target)) errors.push(`${where}: missing target`);
  if (typeof step.text !== 'string' || step.text.trim() === '') errors.push(`${where}: missing text`);
  if (needsValue && step.action === StepAction.Type && (step.value ?? '') === '') errors.push(`${where}: type step needs a value`);
  if (needsValue && step.action === StepAction.Select && (step.value ?? '').trim() === '') errors.push(`${where}: select step needs an option value`);
  if (needsValue && step.action === StepAction.Upload && (step.value ?? '').trim() === '') errors.push(`${where}: upload step needs a url value`);
  errors.push(...pickToggleErrors(where, step, needsValue), ...waitErrors(where, step), ...rememberErrors(where, step));
  Object.keys(step).filter((key) => !STEP_KEYS.has(key)).forEach((key) => errors.push(`${where}: unknown key "${key}"`));
  return errors;
}

function cleanupErrors(tourId: string, tour: Tour, steps: readonly TourStep[]): string[] {
  const where = (index: number): string => `tour ${tourId} step ${index + 1}`;
  const errors: string[] = [];
  if (tour.allowSave !== true && steps.some((step) => step.creates === true || step.cleanup === true)) errors.push(`tour ${tourId}: creates and cleanup steps need allowSave: true`);
  steps.forEach((step, index) => {
    if (step.creates === true && !steps.slice(index + 1).some((later) => later.cleanup === true)) errors.push(`${where(index)}: creates needs a later cleanup step`);
    if (step.cleanup !== true) return;
    if (!steps.slice(0, index).some((earlier) => earlier.creates === true)) errors.push(`${where(index)}: cleanup needs an earlier creates step`);
    if (step.optional === true) errors.push(`${where(index)}: cleanup step cannot be optional`);
    if (step.action !== StepAction.Click) errors.push(`${where(index)}: cleanup step must be a click`);
  });
  return errors;
}

/** Checks tour data and lists every problem found; `valid` is true only when the list is empty. */
export function validateTours(tours: readonly Tour[]): TourValidation {
  const errors: string[] = [];
  const seen = new Set<string>();
  tours.forEach((tour, index) => {
    const id = typeof tour.id === 'string' && tour.id.trim() !== '' ? tour.id : `#${index + 1}`;
    if (seen.has(id)) errors.push(`tour ${id}: duplicate id`);
    seen.add(id);
    const steps = Array.isArray(tour.steps) ? tour.steps : [];
    if (steps.length === 0) errors.push(`tour ${id}: has no steps`);
    if (tour.allowWrites === true && tour.recipe !== true) errors.push(`tour ${id}: allowWrites needs recipe: true`);
    steps.forEach((step, stepIndex) => errors.push(...stepErrors(id, stepIndex, step)));
    errors.push(...cleanupErrors(id, tour, steps), ...sharedTargetErrors(id, steps));
  });
  return { valid: errors.length === 0, errors };
}
