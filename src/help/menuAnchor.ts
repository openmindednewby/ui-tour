import type { HelpRect } from './helpOnboardingTypes';

const GAP = 4;
const EDGE = 8;

/** Where a right-aligned dropdown sits in the viewport. */
export interface MenuAnchor {
  readonly top: number;
  readonly right: number;
  readonly maxWidth: number;
}

/** Places a menu of minWidth under the trigger, right edges aligned, kept inside the viewport width. */
export function menuAnchor(trigger: HelpRect, viewportWidth: number, minWidth: number): MenuAnchor {
  const alignedRight = viewportWidth - (trigger.x + trigger.width);
  const furthestRight = viewportWidth - EDGE - minWidth;
  return {
    top: trigger.y + trigger.height + GAP,
    right: Math.max(EDGE, Math.min(alignedRight, furthestRight)),
    maxWidth: viewportWidth - EDGE * 2,
  };
}
