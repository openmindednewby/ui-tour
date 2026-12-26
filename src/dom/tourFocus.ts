import { isKeyboardOnCaption } from './tabStops';

let focusedByTour: Element | null = null;

/** Focuses a field for the tour; false when a person has the keyboard on the caption, who then keeps the focus. */
export function focusByTour(node: HTMLElement): boolean {
  if (isKeyboardOnCaption()) return false;
  node.focus();
  focusedByTour = node;
  return true;
}

export function isFocusedByTour(node: EventTarget | null): boolean {
  return focusedByTour !== null && focusedByTour === node;
}

/** The person took over: the field keeps all its keys from now on. */
export function releaseTourFocus(): void {
  focusedByTour = null;
}
