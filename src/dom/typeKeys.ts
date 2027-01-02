import { isCursorOn } from './cursorGate';
import { markTourKey } from './pressKey';
import { sleep } from './waitForTarget';

export type TextField = HTMLInputElement | HTMLTextAreaElement;

interface Edit {
  text: string;
  inputType: string;
}

const CLEAR: Edit = { text: '', inputType: 'deleteContentBackward' };

function key(node: Element, type: string, letter: string): boolean {
  return node.dispatchEvent(markTourKey(new KeyboardEvent(type, { key: letter, bubbles: true, cancelable: true, composed: true })));
}

function nativeValueSetter(node: TextField): ((value: string) => void) | undefined {
  const proto = node instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  return Object.getOwnPropertyDescriptor(proto, 'value')?.set;
}

function edited(node: TextField, { text, inputType }: Edit, whole: boolean): boolean {
  const data = text === '' ? null : text;
  if (!node.dispatchEvent(new InputEvent('beforeinput', { bubbles: true, cancelable: true, composed: true, inputType, data }))) return false;
  const start = whole ? 0 : node.selectionStart ?? node.value.length;
  const end = whole ? node.value.length : node.selectionEnd ?? start;
  const setter = nativeValueSetter(node);
  if (setter === undefined) return false;
  setter.call(node, node.value.slice(0, start) + text + node.value.slice(end));
  node.setSelectionRange(start + text.length, start + text.length);
  node.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true, inputType, data }));
  return true;
}

function insert(node: TextField, letter: string): boolean {
  if (!key(node, 'keydown', letter)) return true;
  const isDone = document.activeElement === node && key(node, 'keypress', letter) && edited(node, { text: letter, inputType: 'insertText' }, false);
  key(node, 'keyup', letter);
  return isDone;
}

function clearField(node: TextField): boolean {
  return node.value === '' || edited(node, CLEAR, true);
}

/** Types `value` over the focused field one key at a time, each letter reaching the page as an insert; false when the cursor is not on it, `mayGoOn` says no or the page refuses a letter. */
export async function typeKeys(node: TextField, value: string, typeMs: number, mayGoOn: () => boolean): Promise<boolean> {
  if (!isCursorOn(node) || !clearField(node)) return false;
  for (const letter of Array.from(value)) {
    if (!mayGoOn() || !isCursorOn(node) || !insert(node, letter)) return false;
    await sleep(typeMs);
  }
  return true;
}
