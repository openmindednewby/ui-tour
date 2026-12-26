import { useEffect, useRef } from 'react';
import { isPersonEvent } from '../dom/isPersonEvent';
import { isTextEntry, keyTargetOf, usesKey } from '../dom/keyTargets';
import { isCaptionBlocked } from '../dom/tabStops';
import { isFocusedByTour, releaseTourFocus } from '../dom/tourFocus';
import { StepPhase } from '../enums/StepPhase';
import { TourMode } from '../enums/TourMode';
import type { ActiveTour } from '../types';
import type { TourControls } from './useTourControls';

const SHORTCUTS = new Set([' ', 'ArrowLeft', 'ArrowRight', 'Escape']);

export interface KeyRules {
  nextBlocked: boolean;
  fieldKeys: boolean;
  isPersonsTarget: (target: EventTarget | null) => boolean;
}

function belongsToPage({ key }: KeyboardEvent, target: EventTarget | null, rules: KeyRules, pickerOpen: boolean): boolean {
  if (!SHORTCUTS.has(key)) return false;
  if (pickerOpen) return key === ' ' && usesKey(target, key);
  if (key === 'Escape' && isCaptionBlocked()) return false;
  if (rules.isPersonsTarget(target) || (rules.fieldKeys && isTextEntry(target))) return true;
  return !isFocusedByTour(target) && usesKey(target, key);
}

function isEditing({ key }: KeyboardEvent): boolean {
  return key === 'Backspace' || key === 'Delete' || (key.length === 1 && key !== ' ');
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
    let taken: string | null = null;
    const onKey = (event: KeyboardEvent): void => {
      taken = null;
      if (isEditing(event)) releaseTourFocus();
      if (belongsToPage(event, keyTargetOf(event), rulesRef.current, controlsRef.current.pickerOpen)) return;
      if (!handleTourKey(event.key, controlsRef.current, rulesRef.current.nextBlocked)) return;
      taken = event.key;
      event.preventDefault();
      event.stopPropagation();
    };
    const onKeyUp = (event: KeyboardEvent): void => {
      if (taken === event.key) event.stopPropagation();
      taken = null;
    };
    const onPointerDown = (event: Event): void => {
      if (isPersonEvent(event)) releaseTourFocus();
    };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('keyup', onKeyUp, true);
    window.addEventListener('focusin', releaseTourFocus, true);
    window.addEventListener('pointerdown', onPointerDown, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('keyup', onKeyUp, true);
      window.removeEventListener('focusin', releaseTourFocus, true);
      window.removeEventListener('pointerdown', onPointerDown, true);
    };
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
