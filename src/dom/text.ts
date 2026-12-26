import type { TourVars } from '../types';

const WHITESPACE = /\s+/g;
const VARIABLE = /\{(\w+)\}/g;
const COUNT_IN_BRACKETS = /\s*\(\d+\+?\)$/;
const BARE_COUNT = /([\p{L}\s])\d{1,3}\+?$/u;
const PRESS_INPUT = 'input[type="submit"],input[type="button"],input[type="reset"]';
const QUOTE_OR_SLASH = /["\\]/g;

export function normalise(value: string | null | undefined): string {
  return (value ?? '').replace(WHITESPACE, ' ').trim();
}

export function substitute(text: string, vars: TourVars): string {
  return text.replace(VARIABLE, (match: string, key: string) => vars[key] ?? match);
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

/** The name of a control that can be pressed; a submit, button or reset input is named by its value. */
export function controlName(node: Element): string {
  const name = accessibleName(node);
  return name === '' && node.matches(PRESS_INPUT) ? normalise((node as HTMLInputElement).value) : name;
}

/** A name without its trailing count: "Orders (3)", "Inbox 5" and "Inbox5" give the bare word. */
export function withoutCount(name: string): string {
  return name.replace(COUNT_IN_BRACKETS, '').replace(BARE_COUNT, '$1').trim();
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
  if (want instanceof RegExp) return want.test(value);
  return exact === false ? value.includes(want) : value === want;
}
