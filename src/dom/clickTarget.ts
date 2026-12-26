import type { Point } from '../types';

const CHECKABLE_SELECTOR = 'input[type="checkbox"],input[type="radio"],[role="switch"],[role="checkbox"],[role="radio"]';

const TOUR_OVERLAY = '[data-tour-overlay]';

function hitAt(point: Point): Element | null {
  if (typeof document.elementFromPoint !== 'function') return null;
  const top = document.elementFromPoint(point.x, point.y);
  if (top === null || top.closest(TOUR_OVERLAY) === null || typeof document.elementsFromPoint !== 'function') return top;
  return document.elementsFromPoint(point.x, point.y).find((node) => node.closest(TOUR_OVERLAY) === null) ?? null;
}

/** True when nothing outside `node` is on top of it at `point`. */
export function isOnTop(node: Element, point: Point): boolean {
  const hit = hitAt(point);
  return hit !== null && node.contains(hit);
}

/** True when the target is a switch, checkbox or radio, or wraps one: a setting, never a write action. */
export function isToggleControl(node: Element): boolean {
  return node.matches(CHECKABLE_SELECTOR) || node.querySelector(CHECKABLE_SELECTOR) !== null;
}

export function isCheckable(node: Element): boolean {
  return node.matches(CHECKABLE_SELECTOR);
}

/** The element a real pointer press would reach: the hit point inside the target, else its checkable control, else the target. */
export function clickTarget(node: Element, point: Point): Element {
  const hit = hitAt(point);
  if (hit !== null && hit !== node && node.contains(hit)) return hit;
  if (node.matches(CHECKABLE_SELECTOR)) return node;
  return node.querySelector(CHECKABLE_SELECTOR) ?? node;
}
