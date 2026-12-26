let focusedByTour: Element | null = null;

/** Focuses a field for the tour's own typing, so the tour's keys still work there until the person takes over. */
export function focusByTour(node: HTMLElement): void {
  node.focus();
  focusedByTour = node;
}

export function isFocusedByTour(node: EventTarget | null): boolean {
  return focusedByTour !== null && focusedByTour === node;
}

/** The person took over: the field keeps all its keys from now on. */
export function releaseTourFocus(): void {
  focusedByTour = null;
}
