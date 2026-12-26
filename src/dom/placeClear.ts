import type { TargetRect } from '../types';
import { CAPTION_EDGE, CAPTION_GAP, clamp, placeCaption } from './placement';
import type { CaptionSpot, Size } from './placement';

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

/** Places the caption where it covers no part of the target, made shorter when no side has room for all of it. */
export function placeClear(rect: TargetRect | null, size: Size, viewport: Size): CaptionSpot {
  if (rect === null) return placeCaption(rect, size, viewport);
  const target = visibleEdges(rect, viewport);
  const left = clamp((target.left + target.right - size.width) / 2, CAPTION_EDGE, viewport.width - size.width - CAPTION_EDGE);
  const top = clamp((target.top + target.bottom - size.height) / 2, CAPTION_EDGE, viewport.height - size.height - CAPTION_EDGE);
  const below = viewport.height - target.bottom - MARGIN;
  const above = target.top - MARGIN;
  const fitsBeside = size.height <= viewport.height - 2 * CAPTION_EDGE;
  if (size.height <= below) return { left, top: target.bottom + CAPTION_GAP };
  if (size.height <= above) return { left, top: target.top - CAPTION_GAP - size.height };
  if (fitsBeside && size.width <= viewport.width - target.right - MARGIN) return { left: target.right + CAPTION_GAP, top };
  if (fitsBeside && size.width <= target.left - MARGIN) return { left: target.left - CAPTION_GAP - size.width, top };
  if (Math.max(below, above) < MIN_SHORT_HEIGHT) return placeCaption(rect, size, viewport);
  if (below >= above) return { left, top: target.bottom + CAPTION_GAP, maxHeight: below };
  return { left, top: CAPTION_EDGE, maxHeight: above };
}
