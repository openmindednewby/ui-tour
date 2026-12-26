import { findTarget } from '../dom/findTarget';
import type { TourStep, TourVars } from '../types';

/** True when `node` is the step's target or inside it; a target drawn again since is found anew. */
export function liveTargetHolds(known: Element | null, step: TourStep, vars: TourVars, node: EventTarget | null): boolean {
  if (!(node instanceof Node)) return false;
  const target = known?.isConnected === true ? known : findTarget(step.target, vars);
  return target?.contains(node) === true;
}
