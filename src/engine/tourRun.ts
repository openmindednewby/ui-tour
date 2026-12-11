import { StepPhase } from '../enums/StepPhase';
import { TourEventType } from '../enums/TourEventType';
import { TourFailReason } from '../enums/TourFailReason';
import { TourRunState } from '../enums/TourRunState';
import type { ActiveTour, TourEvent, TourRun } from '../types';

export const IDLE_RUN: TourRun = { state: TourRunState.Idle, tourId: '', mode: null, step: 0, reason: null };

export function runningRun(tourId: string, mode: ActiveTour['mode']): TourRun {
  return { state: TourRunState.Running, tourId, mode, step: 0, reason: null };
}

export function runAfterEvent(current: TourRun, event: TourEvent): TourRun {
  if (event.type === TourEventType.Start) return runningRun(event.tourId, event.mode);
  if (current.state === TourRunState.Failed) return current;
  const state = event.type === TourEventType.Finish ? TourRunState.Passed : TourRunState.Quit;
  return { state, tourId: event.tourId, mode: event.mode, step: 0, reason: null };
}

export function failedRun(current: TourRun, active: ActiveTour, reason: TourFailReason): TourRun {
  if (current.state === TourRunState.Failed) return current;
  return { state: TourRunState.Failed, tourId: active.tourId, mode: active.mode, step: active.step + 1, reason };
}

export function failReasonOf(phase: StepPhase): TourFailReason | null {
  if (phase === StepPhase.Missing) return TourFailReason.Missing;
  return phase === StepPhase.Refused ? TourFailReason.Refused : null;
}

export function isFinalRun(run: TourRun): boolean {
  return run.state === TourRunState.Passed || run.state === TourRunState.Failed || run.state === TourRunState.Quit;
}

/** The `data-tour-run-state` value: `idle`, `running`, `passed`, `quit` or `failed:<1-based step>`. */
export function runStateAttribute(run: TourRun): string {
  return run.state === TourRunState.Failed ? `${run.state}:${run.step}` : run.state;
}
