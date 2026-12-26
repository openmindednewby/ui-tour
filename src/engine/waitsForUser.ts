import type { TourStep } from '../types';

/** True when only the person may act on the step; a malformed flag counts as true. */
export function waitsForUser(step: TourStep | null | undefined): boolean {
  return step?.waitForUser !== undefined && step.waitForUser !== false;
}
