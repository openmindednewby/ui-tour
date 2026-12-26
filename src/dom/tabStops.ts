import { ownLabel } from './names';

const TOUR_OVERLAY = '[data-tour-overlay]';
const CAPTION = '[data-tour-overlay] [data-testid="tour-caption"]';
const MODAL = '[role="dialog"][aria-modal="true"],[role="alertdialog"][aria-modal="true"],dialog[aria-modal="true"]';
const NATIVE_STOP = 'a[href],area[href],button,input,select,textarea,summary,iframe,audio[controls],video[controls],[contenteditable]:not([contenteditable="false"])';
const NO_ROLE = new Set([null, 'none', 'presentation']);

function isShown(node: Element): boolean {
  const { width, height } = node.getBoundingClientRect();
  return (width > 0 || height > 0) && window.getComputedStyle(node).visibility !== 'hidden';
}

function isEmptyFocusGuard(node: Element): boolean {
  if (node.matches(NATIVE_STOP) || !NO_ROLE.has(node.getAttribute('role'))) return false;
  return node.childElementCount === 0 && (node.textContent ?? '').trim() === '' && ownLabel(node) === '';
}

function isPassedOverRadio(node: Element, focused: Element | null): boolean {
  if (!(node instanceof HTMLInputElement) || node.type !== 'radio' || node.name === '') return false;
  const group = Array.from(document.querySelectorAll<HTMLInputElement>('input[type="radio"]')).filter((other) => other.name === node.name && other.form === node.form);
  const stop = group.find((other) => other === focused) ?? group.find((other) => other.checked);
  return stop !== undefined && stop !== node;
}

function isStop(node: HTMLElement, focused: Element | null): boolean {
  if (node.tabIndex < 0 || node.matches(':disabled') || node.closest('[inert]') !== null) return false;
  return isShown(node) && !isEmptyFocusGuard(node) && !isPassedOverRadio(node, focused);
}

function focusablesIn(root: Element): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(`${NATIVE_STOP},[tabindex]`));
}

function edgeOf(root: Element, focused: Element | null, backwards: boolean): HTMLElement | null {
  const stops = focusablesIn(root).filter((node) => isStop(node, focused));
  return stops[backwards ? stops.length - 1 : 0] ?? null;
}

function hasStopBeyond(root: Element, focused: Element, backwards: boolean): boolean {
  const nodes = focusablesIn(root);
  const index = nodes.findIndex((node) => node === focused);
  const beyond = backwards ? nodes.slice(0, Math.max(index, 0)) : nodes.slice(index + 1);
  return beyond.some((node) => isStop(node, focused));
}

export function isInCaption(node: EventTarget | null): boolean {
  return node instanceof Element && node.closest(CAPTION) !== null;
}

export function isInTour(node: EventTarget | null): boolean {
  return node instanceof Element && node.closest(TOUR_OVERLAY) !== null;
}

function hasNativeModal(): boolean {
  const knowsModal = typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('selector(:modal)');
  return knowsModal && document.querySelector('dialog:modal') !== null;
}

/** True when the page keeps the focus away from the caption: it is inert, or a native modal dialog is open. */
export function isCaptionBlocked(): boolean {
  const caption = document.querySelector(CAPTION);
  return caption !== null && (caption.closest('[inert]') !== null || hasNativeModal());
}

/** True when a person with the keyboard is on a button of the caption. */
export function isKeyboardOnCaption(): boolean {
  const focused = document.activeElement;
  return isInCaption(focused) && focused?.matches(':focus-visible') === true;
}

/** The app's modal dialog around `node`; the tour's own list does not count. */
export function modalAround(node: EventTarget | null): Element | null {
  const modal = node instanceof Element ? node.closest(MODAL) : null;
  return modal === null || modal.closest(TOUR_OVERLAY) !== null ? null : modal;
}

/** The app's modal dialog on top, by its place in the page; null when none is open. */
export function openModal(): Element | null {
  const modals = Array.from(document.querySelectorAll(MODAL)).filter((modal) => modal.closest(TOUR_OVERLAY) === null && isShown(modal));
  return modals[modals.length - 1] ?? null;
}

/** Where Tab must go so that the caption is part of the round of an open modal; null leaves Tab to the browser. */
export function tourTabStop(focused: Element | null, backwards: boolean, lostInCaption: boolean): HTMLElement | null {
  const caption = document.querySelector(CAPTION);
  const modal = modalAround(focused) ?? openModal();
  if (caption === null || modal === null) return null;
  if (focused === null || focused === document.body) return edgeOf(lostInCaption ? caption : modal, null, backwards) ?? edgeOf(caption, null, backwards);
  const inCaption = caption.contains(focused);
  if (!inCaption && !modal.contains(focused)) return null;
  const here = inCaption ? caption : modal;
  if (hasStopBeyond(here, focused, backwards)) return null;
  return edgeOf(inCaption ? modal : caption, focused, backwards) ?? edgeOf(here, focused, backwards);
}
