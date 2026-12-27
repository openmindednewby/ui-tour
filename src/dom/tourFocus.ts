import { isKeyboardOnCaption } from './tabStops';

let focusedByTour: Element | null = null;
let isVisiting = false;

/** True while a field gets the focus for a moment only, to hear it; the focus goes straight back to the caption. */
export function isFocusVisit(): boolean {
  return isVisiting;
}

function visit(node: HTMLElement): void {
  const button = document.activeElement;
  isVisiting = true;
  node.focus({ preventScroll: true });
  if (button instanceof HTMLElement) button.focus({ preventScroll: true });
  isVisiting = false;
}

/** Focuses a field for the tour; false when a person has the keyboard on the caption, who then keeps the focus. */
export function focusByTour(node: HTMLElement): boolean {
  if (isKeyboardOnCaption()) {
    visit(node);
    return false;
  }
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
