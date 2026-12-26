import { normalise } from './text';

/** The native `<select>` a target is or wraps, else null. */
export function selectOf(node: Element): HTMLSelectElement | null {
  if (node instanceof HTMLSelectElement) return node;
  return node.querySelector('select');
}

function optionIndexOf(select: HTMLSelectElement, wanted: string): number {
  const clean = normalise(wanted).toLowerCase();
  return Array.from(select.options).findIndex((option) => option.value === wanted || normalise(option.textContent).toLowerCase() === clean);
}

/** The option whose value or label equals `wanted`, else null. */
export function optionOf(select: HTMLSelectElement, wanted: string): HTMLOptionElement | null {
  return select.options[optionIndexOf(select, wanted)] ?? null;
}

/** Picks the option whose value or label equals `wanted` and fires input + change as a user pick would; false when no option matches. */
export function chooseOption(select: HTMLSelectElement, wanted: string): boolean {
  const index = optionIndexOf(select, wanted);
  if (index < 0) return false;
  const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')?.set;
  const value = select.options[index]?.value ?? '';
  if (setter !== undefined) setter.call(select, value);
  else select.value = value;
  select.dispatchEvent(new Event('input', { bubbles: true }));
  select.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}
