import type { StepAction } from '../enums/StepAction';
import { StepPhase } from '../enums/StepPhase';
import { TourMode } from '../enums/TourMode';
import type { ActiveTour } from '../types';
import { isUserAction } from './useGuideAwait';

/** True while a Next press would cancel a click, upload or pick in Show me, or in Auto when `autoBlocks`. */
export function showClickPending(active: ActiveTour | null, phase: StepPhase, action: StepAction | null, autoBlocks = false): boolean {
  if (active === null) return false;
  const blocks = active.mode === TourMode.Show || (active.mode === TourMode.Auto && autoBlocks);
  return blocks && phase === StepPhase.Loading && isUserAction(action);
}
