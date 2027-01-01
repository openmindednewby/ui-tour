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
