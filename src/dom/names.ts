import { normalise } from './text';

const SKIPPED = new Set(['SCRIPT', 'STYLE', 'SELECT', 'DATALIST', 'TEXTAREA', 'TEMPLATE', 'NOSCRIPT']);
const PRESS_INPUT = 'input[type="submit"],input[type="button"],input[type="reset"]';
const FIELD = 'input,select,textarea';
const COUNT_IN_BRACKETS = /\s*\(\d+\+?\)$/;
const BARE_COUNT = /([\p{L}\s])\d{1,3}\+?$/u;

type Skip = (node: Element) => boolean;

const skipNothing: Skip = () => false;
const isField: Skip = (node) => node.matches(FIELD);

function labelledBy(node: Element): string {
  const ids = (node.getAttribute('aria-labelledby') ?? '').split(/\s+/).filter((id) => id !== '');
  return normalise(ids.map((id) => document.getElementById(id)?.textContent ?? '').join(' '));
}

/** The label an element gives itself, without any of the text it holds. */
export function ownLabel(node: Element): string {
  const labelled = labelledBy(node);
  return labelled !== '' ? labelled : normalise(node.getAttribute('aria-label'));
}

function nativeName(node: Element): string {
  if (node instanceof HTMLImageElement) return normalise(node.alt);
  if (node.matches(PRESS_INPUT)) return normalise((node as HTMLInputElement).value);
  if (node.matches('input[type="image"]')) return normalise(node.getAttribute('alt'));
  if (!node.matches(FIELD)) return '';
  return normalise(Array.from((node as HTMLInputElement).labels ?? [], (label) => spokenContent(label, isField)).join(' '));
}

function spokenPart(child: Node, skip: Skip): string {
  if (child.nodeType === Node.TEXT_NODE) return child.nodeValue ?? '';
  if (!(child instanceof Element) || SKIPPED.has(child.tagName.toUpperCase()) || child.getAttribute('aria-hidden') === 'true' || skip(child)) return '';
  const label = ownLabel(child);
  if (label !== '') return label;
  const native = nativeName(child);
  return native !== '' ? native : spokenContent(child, skip);
}

function spokenContent(node: Element, skip: Skip): string {
  return normalise(Array.from(node.childNodes, (child) => spokenPart(child, skip)).join(' '));
}

function rawText(node: Node, skip: Skip): string {
  if (node.nodeType === Node.TEXT_NODE) return node.nodeValue ?? '';
  if (node instanceof Element && (SKIPPED.has(node.tagName.toUpperCase()) || skip(node))) return '';
  return Array.from(node.childNodes, (child) => rawText(child, skip)).join('');
}

function firstOf(...names: string[]): string {
  return names.find((name) => name !== '') ?? '';
}

/** What a screen reader calls the element; the options of a `<select>` are never part of it. */
export function spokenName(node: Element, skip: Skip = skipNothing): string {
  const content = SKIPPED.has(node.tagName.toUpperCase()) ? '' : spokenContent(node, skip);
  return firstOf(ownLabel(node), nativeName(node), content, normalise(node.getAttribute('title')), normalise(node.getAttribute('placeholder')));
}

/** Every reading of the name that a rule must hold for: the spoken one and the bare text as written. */
export function namesOf(node: Element, skip: Skip = skipNothing): string[] {
  const written = firstOf(normalise(node.getAttribute('aria-label')), normalise(rawText(node, skip)));
  return Array.from(new Set([spokenName(node, skip), written])).filter((name) => name !== '');
}

/** The name without a trailing count: "(3)" everywhere, a bare "3" only when `bare` is set. */
export function withoutCount(name: string, bare: boolean): string {
  const short = name.replace(COUNT_IN_BRACKETS, '');
  return (bare ? short.replace(BARE_COUNT, '$1') : short).trim();
}
