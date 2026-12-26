import { useEffect, useState } from 'react';
import type { MutableRefObject } from 'react';
import { findTarget } from '../dom/findTarget';
import { isPersonEvent } from '../dom/isPersonEvent';
import { hasActed, markActed } from '../engine/tourSession';
import { waitsForUser } from '../engine/waitsForUser';
import { StepAction } from '../enums/StepAction';
import { StepPhase } from '../enums/StepPhase';
import type { ActiveTour, TourStep, TourVars } from '../types';

const DISABLED_SELECTOR = '[aria-disabled="true"]';

export interface UserWaitOptions {
  active: ActiveTour | null;
  phase: StepPhase;
  step: TourStep | null;
  vars: TourVars;
  nodeRef: MutableRefObject<Element | null>;
  next: () => void;
  delayMs: number;
  paused: boolean;
}

function hasText(field: EventTarget | null): boolean {
  if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) return field.value.trim() !== '';
  return field instanceof Element && (field.textContent ?? '').trim() !== '';
}

function listenForAct(action: StepAction, isInTarget: (event: Event) => boolean, onAct: () => void): () => void {
  let typed = false;
  const onClick = (event: Event): void => {
    const pressable = event.target instanceof Element && event.target.closest(DISABLED_SELECTOR) === null;
    if (action === StepAction.Click && pressable && isInTarget(event)) onAct();
  };
  const onChange = (event: Event): void => {
    if ((action === StepAction.Upload || action === StepAction.Select) && isInTarget(event)) onAct();
  };
  const onInput = (event: Event): void => {
    if (isInTarget(event)) typed = true;
  };
  const onFieldDone = (event: Event): void => {
    if (action === StepAction.Type && typed && isInTarget(event) && hasText(event.target)) onAct();
  };
  const onKey = (event: KeyboardEvent): void => {
    if (event.key === 'Enter' && !event.isComposing) onFieldDone(event);
  };
  document.addEventListener('click', onClick, true);
  document.addEventListener('change', onChange, true);
  document.addEventListener('input', onInput, true);
  document.addEventListener('focusout', onFieldDone, true);
  document.addEventListener('keydown', onKey, true);
  return () => {
    document.removeEventListener('click', onClick, true);
    document.removeEventListener('change', onChange, true);
    document.removeEventListener('input', onInput, true);
    document.removeEventListener('focusout', onFieldDone, true);
    document.removeEventListener('keydown', onKey, true);
  };
}

/** Goes on from a `waitForUser` step after the person's own act on the target; returns true while it still waits. */
export function useUserWait({ active, phase, step, vars, nodeRef, next, delayMs, paused }: UserWaitOptions): boolean {
  const [doneStep, setDoneStep] = useState<ActiveTour | null>(null);
  const waits = active !== null && waitsForUser(step) && phase === StepPhase.Ready;
  const done = waits && (doneStep === active || hasActed(active));
  useEffect(() => {
    if (!waits || done || step === null) return undefined;
    const isInTarget = (event: Event): boolean => {
      if (!isPersonEvent(event)) return false;
      const node = nodeRef.current?.isConnected === true ? nodeRef.current : findTarget(step.target, vars);
      return node !== null && event.target instanceof Node && node.contains(event.target);
    };
    return listenForAct(step.action, isInTarget, () => {
      markActed(active);
      setDoneStep(active);
    });
  }, [waits, done, active, step, vars, nodeRef]);
  useEffect(() => {
    if (!done || paused) return undefined;
    const timer = setTimeout(next, delayMs);
    return () => clearTimeout(timer);
  }, [done, paused, next, delayMs]);
  return waits && !done;
}
