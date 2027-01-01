import type { TourVars } from '../types';

const WHITESPACE = /\s+/g;
const VARIABLE = /\{(\w+)\}/g;
const STATEFUL_FLAGS = /[gy]/g;
const QUOTE_OR_SLASH = /["\\]/g;

export function normalise(value: string | null | undefined): string {
  return (value ?? '').replace(WHITESPACE, ' ').trim();
}

export function substitute(text: string, vars: TourVars): string {
  return text.replace(VARIABLE, (match: string, key: string) => vars[key] ?? match);
}

const CSS_UNSAFE = /[^\w-]/g;
const BACKSLASH = String.fromCharCode(92);

/** Escapes a value for a CSS selector, so a variable can never close a quote or add a selector. */
export function cssEscape(value: string): string {
  return value.replace(CSS_UNSAFE, (char: string) => `${BACKSLASH}${(char.codePointAt(0) ?? 0).toString(16)} `);
}

/** Fills `{name}` with each value CSS-escaped; the author's template is kept as written. */
export function substituteInSelector(text: string, vars: TourVars): string {
  const escaped = Object.fromEntries(Object.entries(vars).map(([key, value]) => [key, value === undefined ? undefined : cssEscape(value)]));
  return substitute(text, escaped);
}

export function escapeQuotes(value: string): string {
  return value.replace(QUOTE_OR_SLASH, '\\$&');
}

function nonEmpty(value: string | null | undefined): value is string {
  return value !== null && value !== undefined && value.trim() !== '';
}

export function accessibleName(node: Element): string {
  const label = node.getAttribute('aria-label');
  return normalise(nonEmpty(label) ? label : node.textContent);
}

function labelFor(node: Element): string | null {
  if (node.id === '') return null;
  return document.querySelector(`label[for="${escapeQuotes(node.id)}"]`)?.textContent ?? null;
}

function labelledBy(node: Element): string | null {
  const id = node.getAttribute('aria-labelledby');
  if (!nonEmpty(id)) return null;
  return document.getElementById(id)?.textContent ?? null;
}

export function fieldLabel(node: Element): string {
  const candidates = [node.getAttribute('aria-label'), labelFor(node), labelledBy(node), node.getAttribute('placeholder')];
  return normalise(candidates.find(nonEmpty));
}

export function matchesName(value: string, want: string | RegExp, exact: boolean | undefined): boolean {
  if (want instanceof RegExp) return new RegExp(want.source, want.flags.replace(STATEFUL_FLAGS, '')).test(value);
  return exact === false ? value.includes(want) : value === want;
}
