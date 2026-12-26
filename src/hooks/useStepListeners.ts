import { useEffect, useRef } from 'react';
import { isTextEntry, isTourButton, keyTargetOf } from '../dom/keyTargets';
import { StepPhase } from '../enums/StepPhase';
import { TourMode } from '../enums/TourMode';
import type { ActiveTour } from '../types';
import type { TourControls } from './useTourControls';

const FIELD_KEYS = new Set([' ', 'ArrowLeft', 'ArrowRight', 'Escape']);

export interface KeyRules {
  nextBlocked: boolean;
  fieldKeys: boolean;
  buttonSpace: boolean;
  isPersonsTarget: (target: EventTarget | null) => boolean;
}

function belongsToPage(event: KeyboardEvent, rules: KeyRules, pickerOpen: boolean): boolean {
  const target = keyTargetOf(event);
  if (!pickerOpen && FIELD_KEYS.has(event.key) && rules.isPersonsTarget(target)) return true;
  if (rules.buttonSpace && event.key === ' ' && isTourButton(target)) return true;
  return rules.fieldKeys && !pickerOpen && FIELD_KEYS.has(event.key) && isTextEntry(target);
}

export function handleTourKey(key: string, controls: TourControls, nextBlocked = false): boolean {
  if (key === 'F2') controls.openPicker();
  else if (controls.pickerOpen && key === 'Escape') controls.closePicker();
  else if (controls.active === null) return false;
  else if (key === 'Escape') controls.end();
  else if (key === 'ArrowRight') {
    if (!nextBlocked) controls.next();
  }
  else if (key === 'ArrowLeft') controls.back();
  else if (key === ' ' && controls.active.mode === TourMode.Auto) controls.togglePause();
  else return false;
  return true;
}

export function useTourKeys(controls: TourControls, rules: KeyRules): void {
  const controlsRef = useRef(controls);
  controlsRef.current = controls;
  const rulesRef = useRef(rules);
  rulesRef.current = rules;
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (belongsToPage(event, rulesRef.current, controlsRef.current.pickerOpen)) return;
      if (!handleTourKey(event.key, controlsRef.current, rulesRef.current.nextBlocked)) return;
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);
}

export function useAutoAdvance(active: ActiveTour | null, phase: StepPhase, paused: boolean, autoMs: number, next: () => void): void {
  useEffect(() => {
    if (active === null || active.mode !== TourMode.Auto || paused) return undefined;
    if (phase !== StepPhase.Ready) return undefined;
    const timer = setTimeout(next, autoMs);
    return () => clearTimeout(timer);
  }, [active, phase, paused, autoMs, next]);
}


export function useRectTracking(phase: StepPhase, refreshRect: () => void): void {
  useEffect(() => {
    if (phase === StepPhase.Idle || phase === StepPhase.Missing) return undefined;
    window.addEventListener('resize', refreshRect);
    window.addEventListener('scroll', refreshRect, true);
    return () => {
      window.removeEventListener('resize', refreshRect);
      window.removeEventListener('scroll', refreshRect, true);
    };
  }, [phase, refreshRect]);
}
