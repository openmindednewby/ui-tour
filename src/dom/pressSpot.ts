import type { Point } from '../types';
import { clickTarget, isOnTop } from './clickTarget';
import { rectOf } from './pointer';

const CONTROL = 'a[href],button,input,select,summary,textarea,[role="button"],[role="link"],[role="menuitem"],[role="option"],[role="tab"],[role="switch"],[role="checkbox"],[role="radio"]';
const INNER_CONTROL = `${CONTROL},[tabindex]:not([tabindex="-1"])`;
const FRACTIONS = [0.5, 0.25, 0.75, 0.1, 0.9];

export interface PressSpot {
  point: Point | null;
  blocked: Element | null;
}

function otherControlAt(node: Element, point: Point): Element | null {
  const landing = clickTarget(node, point);
  const inner = landing === node ? node : landing.closest(INNER_CONTROL);
  if (inner !== null && inner !== node && node.contains(inner)) return inner;
  return node.matches(CONTROL) ? null : node.closest(CONTROL);
}

/** The first point of `node`, `preferred` first, where a click lands on no control that `mayPress` refuses. */
export function pressSpotOf(node: Element, preferred: Point, mayPress: (control: Element) => boolean): PressSpot {
  const { left, top, width, height } = rectOf(node);
  const others = FRACTIONS.flatMap((y) => FRACTIONS.map((x) => ({ x: Math.round(left + width * x), y: Math.round(top + height * y) }))).filter((point) => isOnTop(node, point));
  let blocked: Element | null = null;
  for (const point of [preferred, ...others]) {
    const control = otherControlAt(node, point);
    if (control === null || mayPress(control)) return { point, blocked: null };
    blocked ??= control;
  }
  return { point: null, blocked };
}
