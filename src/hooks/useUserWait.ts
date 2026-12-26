import { useEffect, useRef, useState } from 'react';
import type { MutableRefObject } from 'react';
import { isPersonEvent } from '../dom/isPersonEvent';
import { hasActed, markActed } from '../engine/tourSession';
import { waitsForUser } from '../engine/waitsForUser';
import { StepAction } from '../enums/StepAction';
import { StepPhase } from '../enums/StepPhase';
import type { ActiveTour, TourStep } from '../types';

const DISABLED_SELECTOR = '[aria-disabled="true"]';
const SENDS_OWN_CLICK = 'a, button, input, select, summary, textarea, [role="link"]';
const LISTENED = ['click', 'change', 'input', 'focusout', 'keydown', 'keyup'] as const;

interface ActTrace {
  active: ActiveTour | null;
  typed: boolean;
  keyDown: string | null;
}

export interface UserWaitOptions {
  active: ActiveTour | null;
  phase: StepPhase;
  step: TourStep | null;
  isInTarget: (node: EventTarget | null) => boolean;
  next: () => void;
  delayMs: number;
  paused: boolean;
}

function hasText(field: EventTarget | null): boolean {
  if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) return field.value.trim() !== '';
  return field instanceof Element && (field.textContent ?? '').trim() !== '';
}

function isKeyPress(event: KeyboardEvent, trace: ActTrace): boolean {
  const startedHere = trace.keyDown === event.key;
  trace.keyDown = null;
  if (!startedHere || !(event.target instanceof Element) || event.target.matches(SENDS_OWN_CLICK)) return false;
  return event.key === 'Enter' || (event.key === ' ' && event.target.getAttribute('role') === 'button');
}

function isPress(event: Event, trace: ActTrace): boolean {
  if (!(event.target instanceof Element) || event.target.closest(DISABLED_SELECTOR) !== null) return false;
  return event.type === 'click' || (event instanceof KeyboardEvent && event.type === 'keyup' && isKeyPress(event, trace));
}

function endsTyping(event: Event): boolean {
  return event.type === 'focusout' || (event instanceof KeyboardEvent && event.type === 'keydown' && event.key === 'Enter' && !event.isComposing);
}

function completes(action: StepAction, event: Event, trace: ActTrace): boolean {
  if (event.type === 'input') trace.typed = true;
  if (event instanceof KeyboardEvent && event.type === 'keydown') trace.keyDown = event.key;
  if (action === StepAction.Click) return isPress(event, trace);
  if (action === StepAction.Type) return trace.typed && endsTyping(event) && hasText(event.target);
  return event.type === 'change';
}

function useLatest<T>(value: T): MutableRefObject<T> {
  const ref = useRef(value);
  ref.current = value;
  return ref;
}

/** Goes on from a `waitForUser` step after the person's own act on the target; returns true while it still waits. */
export function useUserWait({ active, phase, step, isInTarget, next, delayMs, paused }: UserWaitOptions): boolean {
  const [doneStep, setDoneStep] = useState<ActiveTour | null>(null);
  const trace = useRef<ActTrace>({ active: null, typed: false, keyDown: null });
  const isInTargetRef = useLatest(isInTarget);
  const waits = active !== null && waitsForUser(step) && phase === StepPhase.Ready;
  const done = waits && (doneStep === active || hasActed(active));
  const action = step?.action ?? StepAction.None;
  useEffect(() => {
    if (!waits || done) return undefined;
    if (trace.current.active !== active) trace.current = { active, typed: false, keyDown: null };
    const onEvent = (event: Event): void => {
      if (!isPersonEvent(event) || !isInTargetRef.current(event.target) || !completes(action, event, trace.current)) return;
      markActed(active);
      setDoneStep(active);
    };
    LISTENED.forEach((type) => document.addEventListener(type, onEvent, true));
    return () => LISTENED.forEach((type) => document.removeEventListener(type, onEvent, true));
  }, [waits, done, active, action, isInTargetRef]);
  useEffect(() => {
    if (!done || paused) return undefined;
    const timer = setTimeout(next, delayMs);
    return () => clearTimeout(timer);
  }, [done, paused, next, delayMs]);
  return waits && !done;
}
