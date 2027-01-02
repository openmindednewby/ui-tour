import type { TargetRect } from '../types';
import { CAPTION_EDGE, CAPTION_GAP, clamp, placeCaption } from './placement';
import type { CaptionSpot, Position, Size } from './placement';

const MIN_SHORT_HEIGHT = 120;
const MARGIN = CAPTION_GAP + CAPTION_EDGE;

interface Edges {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

function visibleEdges(rect: TargetRect, viewport: Size): Edges {
  return {
    left: clamp(rect.left, 0, viewport.width),
    right: clamp(rect.left + rect.width, 0, viewport.width),
    top: clamp(rect.top, 0, viewport.height),
    bottom: clamp(rect.top + rect.height, 0, viewport.height),
  };
}

function sidesInOrder(target: Edges, size: Size, viewport: Size): ReadonlyArray<Position | null> {
  const left = clamp((target.left + target.right - size.width) / 2, CAPTION_EDGE, viewport.width - size.width - CAPTION_EDGE);
  const top = clamp((target.top + target.bottom - size.height) / 2, CAPTION_EDGE, viewport.height - size.height - CAPTION_EDGE);
  const fitsBeside = size.height <= viewport.height - 2 * CAPTION_EDGE;
  return [
    size.height <= target.top - MARGIN ? { left, top: target.top - CAPTION_GAP - size.height } : null,
    size.height <= viewport.height - target.bottom - MARGIN ? { left, top: target.bottom + CAPTION_GAP } : null,
    fitsBeside && size.width <= target.left - MARGIN ? { left: target.left - CAPTION_GAP - size.width, top } : null,
    fitsBeside && size.width <= viewport.width - target.right - MARGIN ? { left: target.right + CAPTION_GAP, top } : null,
  ];
}

/** Places the caption on the first of top, bottom, left, right of the target that holds it, made shorter when none does; never on the target. */
export function placeClear(rect: TargetRect | null, size: Size, viewport: Size): CaptionSpot {
  if (rect === null) return placeCaption(rect, size, viewport);
  const target = visibleEdges(rect, viewport);
  const side = sidesInOrder(target, size, viewport).find((spot) => spot !== null);
  if (side !== undefined && side !== null) return side;
  const below = viewport.height - target.bottom - MARGIN;
  const above = target.top - MARGIN;
  if (Math.max(below, above) < MIN_SHORT_HEIGHT) return placeCaption(rect, size, viewport);
  const left = clamp((target.left + target.right - size.width) / 2, CAPTION_EDGE, viewport.width - size.width - CAPTION_EDGE);
  if (above >= below) return { left, top: CAPTION_EDGE, maxHeight: above };
  return { left, top: target.bottom + CAPTION_GAP, maxHeight: below };
}
