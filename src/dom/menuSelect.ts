import { escapeQuotes, normalise } from './text';
import { sleep } from './waitForTarget';

export interface MenuPick {
  wanted: string;
  waitMs: number;
  isCancelled: () => boolean;
  settle?: (option: Element) => Promise<void>;
  press: (control: Element) => Promise<boolean>;
}

const POLL_MS = 100;
const MENU_OPTION_SELECTOR = '[role="option"],[role="menuitem"]';

/** The menu trigger a target is or wraps: the element that declares `aria-haspopup`, else null. */
export function menuTriggerOf(node: Element): Element | null {
  return node.matches('[aria-haspopup]') ? node : node.querySelector('[aria-haspopup]');
}

function menuOptionOf(testID: string, wanted: string): Element | null {
  const byValue = testID === '' ? null : document.querySelector(`[data-testid="${escapeQuotes(`${testID}-option-${wanted}`)}"]`);
  if (byValue !== null) return byValue;
  const clean = normalise(wanted).toLowerCase();
  return Array.from(document.querySelectorAll(MENU_OPTION_SELECTOR)).find((option) => normalise(option.textContent).toLowerCase() === clean) ?? null;
}

async function waitForOption(testID: string, { wanted, waitMs, isCancelled }: MenuPick): Promise<Element | null> {
  const deadline = performance.now() + waitMs;
  for (;;) {
    const option = menuOptionOf(testID, wanted);
    const remaining = deadline - performance.now();
    if (option !== null || isCancelled() || remaining <= 0) return option;
    await sleep(Math.min(POLL_MS, remaining));
  }
}

/** Opens a menu select and presses the wanted option; false when none appears or `press` refuses. */
export async function chooseMenuOption(node: Element, pick: MenuPick): Promise<boolean> {
  const trigger = menuTriggerOf(node);
  if (trigger === null || !(await pick.press(trigger))) return false;
  const testID = node.getAttribute('data-testid') ?? '';
  const found = await waitForOption(testID, pick);
  if (found !== null) await pick.settle?.(found);
  const option = menuOptionOf(testID, pick.wanted);
  return found !== null && option !== null && !pick.isCancelled() && (await pick.press(option));
}
