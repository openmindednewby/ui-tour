import type { TargetRect } from '../types';
import { placeCaption } from './placement';
import type { CaptionSpot, Size } from './placement';

/** Places the caption where it covers no part of the target, made shorter when no side has room for all of it. */
export function placeClear(rect: TargetRect | null, size: Size, viewport: Size): CaptionSpot {
  return placeCaption(rect, size, viewport);
}
