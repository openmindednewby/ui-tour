import { isControl } from './landing';
import { modalAround } from './tabStops';

const NON_TEXT_TYPES = new Set(['button', 'checkbox', 'color', 'file', 'image', 'radio', 'range', 'reset', 'submit']);
const ARROW_KEYS = new Set(['ArrowLeft', 'ArrowRight']);
const PLAYER = 'audio[controls],video[controls]';
const ARROW_USER = 'select,input[type="radio"],input[type="range"],input[type="color"],[role="radio"],[role="slider"],[role="spinbutton"],[role="tab"],[role="option"],[role="listbox"],[role="combobox"],[role="menuitem"],[role="menuitemcheckbox"],[role="menuitemradio"],[role="treeitem"],[role="gridcell"],[role="scrollbar"]';
const OPEN_LIST = '[role="menu"],[role="listbox"],[aria-haspopup][aria-expanded="true"]';
const FRAME = '[role="tabpanel"],[role="region"],[role="dialog"],[role="alertdialog"],[role="main"],[role="document"],[role="article"],[role="log"],[role="none"],[role="presentation"]';

/** True when the element takes typed text: a text input, a textarea or an editable element. */
export function isTextEntry(target: EventTarget | null): boolean {
  if (target instanceof HTMLInputElement) return !NON_TEXT_TYPES.has(target.type);
  if (target instanceof HTMLTextAreaElement) return true;
  if (!(target instanceof Element)) return false;
  const editable = target.closest('[contenteditable]');
  return editable !== null && editable.getAttribute('contenteditable') !== 'false';
}

/** True when the focused element does something with `key` itself, so a tour shortcut must not take it. */
export function usesKey(target: EventTarget | null, key: string): boolean {
  if (!(target instanceof Element)) return false;
  if (key === 'Escape') return modalAround(target) !== null || target.closest(OPEN_LIST) !== null;
  if (isTextEntry(target) || target.matches(PLAYER)) return true;
  if (ARROW_KEYS.has(key)) return target.matches(ARROW_USER);
  return key === ' ' && (target.matches(ARROW_USER) || (isControl(target) && !target.matches(FRAME)));
}

/** The element a key event started on, also inside an open shadow root. */
export function keyTargetOf(event: KeyboardEvent): EventTarget | null {
  return event.composedPath()[0] ?? event.target;
}
