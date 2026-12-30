import { normalise } from './text';
import { sleep } from './waitForTarget';

export interface TextMatch {
  text: string;
  ignoreCase: boolean;
}

export const MENU_ITEM = '[role="option"],[role="menuitem"],[role="menuitemradio"],[role="menuitemcheckbox"]';
export const LIST_ITEM = `${MENU_ITEM},[role="listitem"],[role="tab"],[role="button"],[role="link"],li,button,a[href]`;
const POLL_MS = 100;

function showsText(node: Element, { text, ignoreCase }: TextMatch): boolean {
  const shown = normalise(node.textContent);
  const wanted = normalise(text);
  return ignoreCase ? shown.toLowerCase() === wanted.toLowerCase() : shown === wanted;
}

/** The innermost item under `root` matching `selector` whose trimmed text equals the wanted text, else null. */
export function itemByText(root: ParentNode, selector: string, match: TextMatch): Element | null {
  const found = Array.from(root.querySelectorAll(selector)).filter((item) => showsText(item, match));
  return found.find((item) => !found.some((other) => other !== item && item.contains(other))) ?? null;
}

/** Polls `find` until it gives an element, the wait runs out or the run is cancelled. */
export async function pollFor(find: () => Element | null, waitMs: number, isCancelled: () => boolean): Promise<Element | null> {
  const deadline = performance.now() + waitMs;
  for (;;) {
    const node = find();
    const remaining = deadline - performance.now();
    if (node !== null || isCancelled() || remaining <= 0) return node;
    await sleep(Math.min(POLL_MS, remaining));
  }
}
