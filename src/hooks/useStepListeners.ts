import { useEffect, useRef } from 'react';
import { StepPhase } from '../enums/StepPhase';
import { TourMode } from '../enums/TourMode';
import type { ActiveTour } from '../types';
import type { TourControls } from './useTourControls';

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

export function useTourKeys(controls: TourControls, nextBlocked: boolean): void {
  const controlsRef = useRef(controls);
  controlsRef.current = controls;
  const blockedRef = useRef(nextBlocked);
  blockedRef.current = nextBlocked;
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (!handleTourKey(event.key, controlsRef.current, blockedRef.current)) return;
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
    if (phase === StepPhase.Idle || phase === StepPhase.Loading) return undefined;
    const timer = setTimeout(next, autoMs);
    return () => clearTimeout(timer);
  }, [active, phase, paused, autoMs, next]);
}


export function useRectTracking(phase: StepPhase, refreshRect: () => void): void {
  useEffect(() => {
    if (phase !== StepPhase.Ready && phase !== StepPhase.Refused) return undefined;
    window.addEventListener('resize', refreshRect);
    window.addEventListener('scroll', refreshRect, true);
    return () => {
      window.removeEventListener('resize', refreshRect);
      window.removeEventListener('scroll', refreshRect, true);
    };
  }, [phase, refreshRect]);
}
