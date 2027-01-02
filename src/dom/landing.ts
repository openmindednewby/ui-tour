import type { Point } from '../types';

const TOUR_OVERLAY = '[data-tour-overlay]';
const CHECKABLE = 'input[type="checkbox"],input[type="radio"],[role="switch"],[role="checkbox"],[role="radio"]';
const MENU_TRIGGER = '[aria-haspopup]';
const BUTTON_OR_LINK = 'button,a[href],input[type="submit"],input[type="button"],input[type="reset"],input[type="image"],[role="button"],[role="link"]';
const ENTRY = '[role="menuitem"],[role="menuitemcheckbox"],[role="menuitemradio"],[role="option"],[role="tab"]';
const FIELD = 'input,select,textarea,[role="textbox"],[role="combobox"],[contenteditable]:not([contenteditable="false"])';
const WIDGET = `${BUTTON_OR_LINK},${CHECKABLE},${MENU_TRIGGER},${ENTRY},${FIELD},summary,[onclick]`;
const FOCUSABLE = '[tabindex]:not([tabindex="-1"])';
const INSIDE_ONLY = 'label,iframe,object,embed,audio[controls],video[controls]';

export interface Landing {
  node: Element | null;
  blocker: Element | null;
}

export function isCheckable(node: Element): boolean {
  return node.matches(CHECKABLE);
}

export function isButtonOrLink(node: Element): boolean {
  return node.matches(BUTTON_OR_LINK);
}

export function isControl(node: Element): boolean {
  return node.matches(WIDGET) || node.matches(FOCUSABLE);
}

/** True for a focusable row, group or panel: its own label names it, not all the text it holds. */
export function isFocusableContainer(node: Element): boolean {
  return !node.matches(WIDGET) && node.matches(FOCUSABLE) && node.hasAttribute('role');
}

/** The part of the tour's own layer a real click at `point` would land on, else null. */
export function overlayAt(point: Point): Element | null {
  return typeof document.elementFromPoint === 'function' ? shadeOf(document.elementFromPoint(point.x, point.y)) : null;
}

function shadeOf(top: Element | null): Element | null {
  return top !== null && top.closest(TOUR_OVERLAY) !== null && takesPointer(top) ? top : null;
}

function hitAt(point: Point): Element | null {
  const top = document.elementFromPoint(point.x, point.y);
  if (top === null || top.closest(TOUR_OVERLAY) === null || shadeOf(top) !== null || typeof document.elementsFromPoint !== 'function') return top;
  return document.elementsFromPoint(point.x, point.y).find((node) => node.closest(TOUR_OVERLAY) === null) ?? null;
}

function onlyOwnControlOf(target: Element): Element | null {
  const found = Array.from(target.querySelectorAll(`${CHECKABLE},${MENU_TRIGGER}`));
  const outer = found.filter((node) => !found.some((other) => other !== node && other.contains(node)));
  return outer.length === 1 ? (outer[0] ?? null) : null;
}

function takesPointer(node: Element): boolean {
  return window.getComputedStyle(node).pointerEvents !== 'none';
}

function looksClickable(node: Element, target: Element): boolean {
  return window.getComputedStyle(node).cursor === 'pointer' && window.getComputedStyle(target).cursor !== 'pointer';
}

function belongsTo(node: Element, own: Element | null): boolean {
  if (own === null) return false;
  return own.contains(node) || (node instanceof HTMLLabelElement && node.control !== null && own.contains(node.control));
}

function foreignControlOn(hit: Element, target: Element, own: Element | null): Element | null {
  for (let node: Element | null = hit; node !== null && node !== target; node = node.parentElement) {
    const interactive = isControl(node) || node.matches(INSIDE_ONLY) || looksClickable(node, target);
    if (interactive && !belongsTo(node, own)) return node;
  }
  return null;
}

/** The element a real press at `point` lands on instead of `target`; null when `target` is topmost there or there is no layout. */
export function coverOf(target: Element, point: Point): Element | null {
  if (!target.isConnected || typeof document.elementFromPoint !== 'function') return null;
  const hit = hitAt(point);
  return hit !== null && target.contains(hit) ? null : (hit ?? target);
}

/** True when the topmost element at `point`, as a real press finds it, is `target` or inside it. */
export function isTopmostAt(target: Element, point: Point): boolean {
  return coverOf(target, point) === null;
}

/** True when something else than the tour itself lies over `target` at `point`. */
export function isCovered(target: Element, point: Point): boolean {
  return coverOf(target, point) !== null;
}

/** Where a click at `point` lands on `target`, or the element that is in the way, whatever covers it. */
export function landingOf(target: Element, point: Point): Landing {
  const own = onlyOwnControlOf(target);
  const direct = own !== null && isCheckable(own) && takesPointer(own) ? own : target;
  if (typeof document.elementFromPoint !== 'function') return { node: direct, blocker: null };
  const hit = hitAt(point);
  if (shadeOf(hit) !== null) return { node: null, blocker: hit };
  if (hit === null || !target.contains(hit)) return { node: null, blocker: hit ?? target };
  if (hit === target) return { node: direct, blocker: null };
  const foreign = foreignControlOn(hit, target, own);
  return foreign === null ? { node: hit, blocker: null } : { node: null, blocker: foreign };
}
