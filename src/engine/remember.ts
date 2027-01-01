import { accessibleName, normalise } from '../dom/text';
import type { TourStep } from '../types';

const DOT_SEGMENTS: ReadonlySet<string> = new Set(['.', '..']);

function sourceOf(node: Element, attribute: string): string | null {
  if (attribute === '') return accessibleName(node);
  for (let holder: Element | null = node; holder !== null; holder = holder.parentElement) {
    if (holder.hasAttribute(attribute)) return holder.getAttribute(attribute);
  }
  return null;
}

function picked(value: string, pattern: string | undefined): string | null {
  if (pattern === undefined) return value;
  const match = new RegExp(pattern).exec(value);
  if (match === null) return null;
  return match[1] ?? match[0];
}

/** The value a `Remember` step keeps: an attribute of the target or the nearest element around it, else its name. */
export function readRemembered(node: Element, step: TourStep): string | null {
  const source = sourceOf(node, (step.value ?? '').trim());
  const value = source === null ? null : picked(normalise(source), step.pattern);
  return value === null || DOT_SEGMENTS.has(value) || value === '' ? null : value;
}
