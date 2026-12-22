import type { StepAction } from '../enums/StepAction';
import { StepPhase } from '../enums/StepPhase';
import { TourMode } from '../enums/TourMode';
import type { ActiveTour } from '../types';
import { isUserAction } from './useGuideAwait';

/** True in Show me while the step's click, upload or pick is not sent yet, so a Next press cannot cancel it. */
export function showClickPending(active: ActiveTour | null, phase: StepPhase, action: StepAction | null): boolean {
  return active !== null && active.mode === TourMode.Show && phase === StepPhase.Loading && isUserAction(action);
}
