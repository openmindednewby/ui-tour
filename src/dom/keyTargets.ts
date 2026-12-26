const NON_TEXT_TYPES = new Set(['button', 'checkbox', 'color', 'file', 'image', 'radio', 'range', 'reset', 'submit']);
const TOUR_BUTTON_SELECTOR = '[data-tour-overlay] button';

/** True when the element takes typed text: a text input, a textarea or an editable element. */
export function isTextEntry(target: EventTarget | null): boolean {
  if (target instanceof HTMLInputElement) return !NON_TEXT_TYPES.has(target.type);
  if (target instanceof HTMLTextAreaElement) return true;
  if (!(target instanceof Element)) return false;
  const editable = target.closest('[contenteditable]');
  return editable !== null && editable.getAttribute('contenteditable') !== 'false';
}

export function isTourButton(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest(TOUR_BUTTON_SELECTOR) !== null;
}

/** The element a key event started on, also inside an open shadow root. */
export function keyTargetOf(event: KeyboardEvent): EventTarget | null {
  return event.composedPath()[0] ?? event.target;
}
