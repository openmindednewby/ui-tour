import { centreOf, dispatchClick } from './pointer';
import { escapeQuotes, normalise } from './text';
import { sleep } from './waitForTarget';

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

async function waitForOption(testID: string, wanted: string, waitMs: number, isCancelled: () => boolean): Promise<Element | null> {
  const deadline = performance.now() + waitMs;
  for (;;) {
    const option = menuOptionOf(testID, wanted);
    const remaining = deadline - performance.now();
    if (option !== null || isCancelled() || remaining <= 0) return option;
    await sleep(Math.min(POLL_MS, remaining));
  }
}

/** Opens a menu select and presses the option whose value or label is `wanted`; false when none appears. */
export async function chooseMenuOption(node: Element, wanted: string, waitMs: number, isCancelled: () => boolean): Promise<boolean> {
  const trigger = menuTriggerOf(node);
  if (trigger === null) return false;
  dispatchClick(trigger, centreOf(trigger));
  const option = await waitForOption(node.getAttribute('data-testid') ?? '', wanted, waitMs, isCancelled);
  if (option === null || isCancelled()) return false;
  dispatchClick(option, centreOf(option));
  return true;
}
