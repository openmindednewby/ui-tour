import { TargetRole } from '../enums/TargetRole';
import type { RoleTarget, StepTarget, TourVars } from '../types';
import { namesOf, withoutCount } from './names';
import { bringIntoView, inScrollPane } from './scrollPane';
import { accessibleName, escapeQuotes, fieldLabel, matchesName, normalise, substitute, substituteInSelector } from './text';

const OVERLAY_SELECTOR = '[data-tour-overlay]';
const SKIP_TAGS = new Set(['SCRIPT', 'STYLE']);

function carriesTestId(node: Element, testId: string | undefined): boolean {
  return testId === undefined || node.getAttribute('data-testid') === testId;
}

const ROLE_SELECTORS: Record<TargetRole, string> = {
  [TargetRole.Button]: 'button,[role="button"],a[href],[role="link"]',
  [TargetRole.Heading]: 'h1,h2,h3,h4,h5,h6,[role="heading"]',
  [TargetRole.Group]: '[role="group"]',
  [TargetRole.Field]: 'input,textarea,[role="textbox"]',
  [TargetRole.Text]: '*',
};

interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const CLIPPING_OVERFLOW = new Set(['hidden', 'clip']);

function contains(outer: Box, inner: Box): boolean {
  return outer.left <= inner.left && outer.top <= inner.top && outer.right >= inner.right && outer.bottom >= inner.bottom;
}

function clips(node: Element): boolean {
  const style = window.getComputedStyle(node);
  const values = `${style.overflow} ${style.overflowX} ${style.overflowY}`.split(' ');
  return values.some((value) => CLIPPING_OVERFLOW.has(value));
}

function clippedAway(node: Element, rect: Box, root: Element | null = null): boolean {
  let box: Box = { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom };
  for (let parent = node.parentElement; parent !== null && parent !== root; parent = parent.parentElement) {
    const outer = parent.getBoundingClientRect();
    if (contains(outer, box) || !clips(parent)) continue;
    box = {
      left: Math.max(box.left, outer.left),
      top: Math.max(box.top, outer.top),
      right: Math.min(box.right, outer.right),
      bottom: Math.min(box.bottom, outer.bottom),
    };
    if (box.right - box.left < 1 || box.bottom - box.top < 1) return true;
  }
  return false;
}

function toBox(rect: Box): Box {
  return { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom };
}

function sized(rect: Box): boolean {
  return rect.right - rect.left >= 1 && rect.bottom - rect.top >= 1;
}

function union(a: Box | null, b: Box): Box {
  if (a === null) return toBox(b);
  return { left: Math.min(a.left, b.left), top: Math.min(a.top, b.top), right: Math.max(a.right, b.right), bottom: Math.max(a.bottom, b.bottom) };
}

function ownTextBox(node: Element): Box | null {
  let box: Box | null = null;
  for (const child of Array.from(node.childNodes)) {
    if (child.nodeType !== Node.TEXT_NODE) continue;
    const range = document.createRange();
    range.selectNodeContents(child);
    if (typeof range.getBoundingClientRect !== 'function') continue;
    const rect = range.getBoundingClientRect();
    if (sized(rect)) box = union(box, rect);
  }
  return box;
}

function hiddenByStyle(node: Element): boolean {
  const style = window.getComputedStyle(node);
  return style.visibility === 'hidden' || style.display === 'none' || style.opacity === '0';
}

function hiddenWithin(node: Element, root: Element): boolean {
  for (let current: Element | null = node; current !== null && current !== root; current = current.parentElement) {
    if (hiddenByStyle(current)) return true;
  }
  return false;
}

function contentBox(node: Element): Box | null {
  let box = ownTextBox(node);
  for (const child of Array.from(node.querySelectorAll('*'))) {
    const rect = child.getBoundingClientRect();
    if (sized(rect) && !hiddenWithin(child, node) && !clippedAway(child, rect, node)) box = union(box, rect);
  }
  return box;
}

function boxOf(node: Element): Box | null {
  const rect = toBox(node.getBoundingClientRect());
  if (sized(rect)) return rect;
  return clips(node) ? null : contentBox(node);
}

function shownBox(node: Element): Box | null {
  return hiddenByStyle(node) ? null : boxOf(node);
}

function outsideViewport(rect: Box): boolean {
  return rect.top < 0 || rect.left < 0 || rect.bottom > window.innerHeight || rect.right > window.innerWidth;
}

function scrollableClip(node: Element): boolean {
  for (let parent = node.parentElement; parent !== null; parent = parent.parentElement) {
    if (!clips(parent) || parent.clientWidth < 1 || parent.clientHeight < 1) continue;
    if (parent.scrollHeight > parent.clientHeight || parent.scrollWidth > parent.clientWidth) return true;
  }
  return false;
}

/** True when the element or its overflowing content has a box, is not hidden by style and no clipping ancestor cuts it to nothing. */
export function isVisible(node: Element): boolean {
  const box = shownBox(node);
  return box !== null && !clippedAway(node, box);
}

/** True when the element is visible, or clipped off the viewport, its scroll pane or a scrollable clip and visible once scrolled into view. */
export function isReachable(node: Element): boolean {
  const box = shownBox(node);
  if (box === null) return false;
  if (!clippedAway(node, box)) return true;
  if (!outsideViewport(box) && !inScrollPane(node) && !scrollableClip(node)) return false;
  bringIntoView(node);
  const moved = shownBox(node);
  return moved !== null && !clippedAway(node, moved);
}

function usable(node: Element): boolean {
  return node.closest(OVERLAY_SELECTOR) === null && isReachable(node);
}

function findText(root: Element, want: string | RegExp, testId: string | undefined): Element | null {
  let best: Element | null = null;
  for (const node of Array.from(root.querySelectorAll('*'))) {
    if (SKIP_TAGS.has(node.tagName) || !carriesTestId(node, testId) || !matchesName(normalise(node.textContent), want, false)) continue;
    if (!usable(node)) continue;
    if (best === null || best.contains(node)) best = node;
  }
  return best;
}

function findByRole(root: Element, target: RoleTarget, want: string | RegExp, testId: string | undefined): Element | null {
  const label = target.role === TargetRole.Field ? fieldLabel : accessibleName;
  let skip = target.nth ?? 0;
  for (const node of Array.from(root.querySelectorAll(ROLE_SELECTORS[target.role]))) {
    if (!carriesTestId(node, testId) || !matchesName(label(node), want, target.exact) || !usable(node)) continue;
    if (skip === 0) return node;
    skip -= 1;
  }
  return null;
}

function wantedName(target: RoleTarget, vars: TourVars): string | RegExp {
  return typeof target.name === 'string' ? substitute(target.name, vars) : target.name;
}

function filled(text: string | undefined, vars: TourVars): string | undefined {
  return text === undefined ? undefined : substitute(text, vars);
}

function rootsOf(target: RoleTarget, vars: TourVars): Element[] {
  const within = target.within === undefined ? undefined : substituteInSelector(target.within, vars);
  return within === undefined ? [document.body] : Array.from(document.querySelectorAll(within));
}

function byTestId(target: string, vars: TourVars): Element[] {
  return Array.from(document.querySelectorAll(`[data-testid="${escapeQuotes(substitute(target, vars))}"]`));
}

function couldBeNamed(node: Element, target: RoleTarget, want: string | RegExp): boolean {
  if (SKIP_TAGS.has(node.tagName)) return false;
  if (target.role === TargetRole.Text) return matchesName(normalise(node.textContent), want, false);
  const names = [accessibleName(node), fieldLabel(node), ...namesOf(node)];
  return [...names, ...names.map((name) => withoutCount(name, false))].some((name) => matchesName(name, want, target.exact));
}

/** Every element a step target can mean, shown or not, whatever its `nth`; nothing is scrolled. */
export function everyTarget(target: StepTarget, vars: TourVars = {}): Element[] {
  if (typeof target === 'string') return byTestId(target, vars);
  const want = wantedName(target, vars);
  const testId = filled(target.testId, vars);
  const named = rootsOf(target, vars).flatMap((root) => Array.from(root.querySelectorAll(ROLE_SELECTORS[target.role])))
    .filter((node) => node.closest(OVERLAY_SELECTOR) === null && carriesTestId(node, testId) && couldBeNamed(node, target, want));
  return target.role === TargetRole.Text ? named.filter((node) => !named.some((other) => other !== node && node.contains(other))) : named;
}

/** Finds the first visible element for a step target: a testID string or a role and accessible name. */
export function findTarget(target: StepTarget, vars: TourVars = {}): Element | null {
  if (typeof target === 'string') return byTestId(target, vars).find(usable) ?? null;
  const want = wantedName(target, vars);
  const testId = filled(target.testId, vars);
  const findIn = (root: Element): Element | null => (target.role === TargetRole.Text ? findText(root, want, testId) : findByRole(root, target, want, testId));
  return rootsOf(target, vars).reduce<Element | null>((found, root) => found ?? findIn(root), null);
}
