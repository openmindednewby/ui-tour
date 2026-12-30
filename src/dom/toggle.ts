const CHECK_INPUT = 'input[type="checkbox"],input[type="radio"]';
const ARIA_STATE = '[aria-checked],[aria-pressed]';

function ariaState(node: Element): boolean | null {
  const value = node.getAttribute('aria-checked') ?? node.getAttribute('aria-pressed');
  if (value === 'true') return true;
  return value === 'false' ? false : null;
}

/** The on/off state a checkbox, switch or toggle button (or the first one inside it) shows, else null. */
export function toggleStateOf(node: Element): boolean | null {
  const input = node.matches(CHECK_INPUT) ? node : node.querySelector(CHECK_INPUT);
  if (input instanceof HTMLInputElement) return input.checked;
  const aria = node.matches(ARIA_STATE) ? node : node.querySelector(ARIA_STATE);
  return aria === null ? null : ariaState(aria);
}
