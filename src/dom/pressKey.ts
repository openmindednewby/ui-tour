import { PressKey } from '../enums/PressKey';
import { isCursorOn } from './cursorGate';
import { isTextEntry } from './keyTargets';

const TOUR_KEYS = new WeakSet<Event>();
const KEYS: ReadonlySet<string> = new Set<string>([PressKey.Escape, PressKey.Enter, PressKey.Tab]);

/** The key a press step names, or null when it names none of Escape, Enter or Tab. */
export function pressKeyOf(value: string | undefined): PressKey | null {
  const key = (value ?? '').trim();
  return KEYS.has(key) ? (key as PressKey) : null;
}

/** Marks `event` as sent by the tour, so the tour's own shortcuts leave it alone. */
export function markTourKey(event: Event): Event {
  TOUR_KEYS.add(event);
  return event;
}

/** True for a key event the tour itself sent, which the tour's own shortcuts leave alone. */
export function isTourKey(event: Event): boolean {
  return TOUR_KEYS.has(event);
}

/** The focused element when it is inside `target`, else `target` itself. */
export function keyReceiver(target: Element): Element {
  const focused = document.activeElement;
  return focused !== null && target.contains(focused) ? focused : target;
}

function send(node: Element, type: string, key: PressKey): boolean {
  const event = new KeyboardEvent(type, { key, code: key, bubbles: true, cancelable: true, composed: true });
  TOUR_KEYS.add(event);
  return node.dispatchEvent(event);
}

function formOfField(node: Element): HTMLFormElement | null {
  return node instanceof HTMLInputElement && isTextEntry(node) ? node.form : null;
}

/** Sends keydown and keyup of `key` to `node` once the cursor is on `target`; Enter in a single-line form field then submits the form unless a handler prevented it. */
export function pressKey(node: Element, key: PressKey, target: Element = node): boolean {
  if (!isCursorOn(target)) return false;
  const kept = send(node, 'keydown', key);
  send(node, 'keyup', key);
  if (kept && key === PressKey.Enter) formOfField(node)?.requestSubmit();
  return true;
}
