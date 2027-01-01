import { isCursorOn } from './cursorGate';
import { markTourKey } from './pressKey';
import { sleep } from './waitForTarget';

export type TextField = HTMLInputElement | HTMLTextAreaElement;

function key(node: Element, type: string, letter: string): boolean {
  return node.dispatchEvent(markTourKey(new KeyboardEvent(type, { key: letter, bubbles: true, cancelable: true, composed: true })));
}

function insert(node: TextField, letter: string): boolean {
  if (!key(node, 'keydown', letter)) return true;
  const isDone = document.activeElement === node && typeof document.execCommand === 'function' && document.execCommand('insertText', false, letter);
  key(node, 'keyup', letter);
  return isDone;
}

function clearField(node: TextField): boolean {
  if (node.value === '') return true;
  node.select();
  return typeof document.execCommand === 'function' && document.execCommand('delete', false);
}

/** Types `value` over the focused field as key presses the browser inserts; false when the cursor is not on it, `mayGoOn` says no or the browser refuses a letter. */
export async function typeKeys(node: TextField, value: string, typeMs: number, mayGoOn: () => boolean): Promise<boolean> {
  if (!isCursorOn(node) || !clearField(node)) return false;
  for (const letter of Array.from(value)) {
    if (!mayGoOn() || !isCursorOn(node) || !insert(node, letter)) return false;
    await sleep(typeMs);
  }
  return true;
}
