import type { Point } from '../types';

let arrived: Point | null = null;

/** Records that the tour cursor has reached `point`. */
export function cursorArrived(point: Point): void {
  arrived = point;
}

/** Forgets where the cursor is, so no input goes out before it moves again. */
export function cursorGone(): void {
  arrived = null;
}

/** True when the cursor has arrived at a point inside `node`. */
export function isCursorOn(node: Element): boolean {
  if (arrived === null) return false;
  const rect = node.getBoundingClientRect();
  return arrived.x >= rect.left && arrived.x <= rect.left + rect.width && arrived.y >= rect.top && arrived.y <= rect.top + rect.height;
}

/** True when the cursor has arrived exactly at `point`. */
export function isCursorAt(point: Point): boolean {
  return arrived !== null && arrived.x === point.x && arrived.y === point.y;
}
