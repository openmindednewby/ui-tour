import { useCallback, useEffect, useRef, useState } from 'react';
import { failedRun, failReasonOf, IDLE_RUN, isFinalRun, runAfterEvent, runningRun } from '../engine/tourRun';
import type { StepPhase } from '../enums/StepPhase';
import { TourMode } from '../enums/TourMode';
import { TourRunState } from '../enums/TourRunState';
import type { ActiveTour, TourEvent, TourRun } from '../types';

export interface TourRunTracker {
  run: TourRun;
  onEvent: (event: TourEvent) => void;
  update: (next: TourRun) => void;
}

export function useTourRun(onEvent?: (event: TourEvent) => void, onRunResult?: (run: TourRun) => void): TourRunTracker {
  const [run, setRun] = useState<TourRun>(IDLE_RUN);
  const runRef = useRef(run);
  const callbacks = useRef({ onEvent, onRunResult });
  callbacks.current = { onEvent, onRunResult };

  const update = useCallback((next: TourRun) => {
    if (next === runRef.current) return;
    runRef.current = next;
    setRun(next);
    if (isFinalRun(next)) callbacks.current.onRunResult?.(next);
  }, []);

  const handleEvent = useCallback((event: TourEvent) => {
    update(runAfterEvent(runRef.current, event));
    callbacks.current.onEvent?.(event);
  }, [update]);

  return { run, onEvent: handleEvent, update };
}

export function useRunWatch(active: ActiveTour | null, phase: StepPhase, tracker: TourRunTracker): void {
  const { run, update } = tracker;
  useEffect(() => {
    if (active !== null && run.state === TourRunState.Idle) update(runningRun(active.tourId, active.mode));
  }, [active, run.state, update]);
  useEffect(() => {
    if (active === null || active.mode !== TourMode.Auto) return;
    const reason = failReasonOf(phase);
    if (reason !== null) update(failedRun(run, active, reason));
  }, [active, phase, run, update]);
}
