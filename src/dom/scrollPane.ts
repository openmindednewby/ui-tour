const SCROLLING_OVERFLOW = new Set(['auto', 'scroll']);
const STICKY_DEPTH = 2;

function scrollPaneOf(node: Element): HTMLElement | null {
  for (let parent = node.parentElement; parent !== null; parent = parent.parentElement) {
    if (parent instanceof HTMLElement && SCROLLING_OVERFLOW.has(window.getComputedStyle(parent).overflowY)) return parent;
  }
  return null;
}

function stickyEdge(pane: HTMLElement, node: Element): number {
  const paneTop = pane.getBoundingClientRect().top;
  let edge = paneTop;
  let level: Element[] = Array.from(pane.children);
  for (let depth = 0; depth < STICKY_DEPTH; depth += 1) {
    for (const child of level) {
      if (child.contains(node) || window.getComputedStyle(child).position !== 'sticky') continue;
      const rect = child.getBoundingClientRect();
      if (rect.top <= paneTop + 1) edge = Math.max(edge, rect.bottom);
    }
    level = level.flatMap((child) => Array.from(child.children));
  }
  return edge;
}

/** True when the element sits inside a pane that scrolls vertically. */
export function inScrollPane(node: Element): boolean {
  return scrollPaneOf(node) !== null;
}

/** Scrolls the target to the centre, then scrolls its pane back so no sticky header covers it. */
export function bringIntoView(node: Element): void {
  if (node instanceof HTMLElement && typeof node.scrollIntoView === 'function') node.scrollIntoView({ block: 'center' });
  const pane = scrollPaneOf(node);
  if (pane === null) return;
  const covered = stickyEdge(pane, node) - node.getBoundingClientRect().top;
  if (covered > 0) pane.scrollTop -= covered;
}
