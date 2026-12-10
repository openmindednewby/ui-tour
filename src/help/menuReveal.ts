export interface HiddenStyle {
  opacity: 0;
  pointerEvents: 'none';
}

const HIDDEN: HiddenStyle = { opacity: 0, pointerEvents: 'none' };

/** Hides an anchored popover until it is placed, so it never paints at a provisional spot and then jumps. */
export function revealStyle(placed: boolean): HiddenStyle | null {
  return placed ? null : HIDDEN;
}
