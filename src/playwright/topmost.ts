export interface TopmostLocator {
  evaluate(fn: (node: Element, half: number) => string | null, half: number): Promise<string | null>;
}

const HALF = 0.5;

function coverName(node: Element, half: number): string | null {
  const box = node.getBoundingClientRect();
  const hit = document.elementFromPoint(box.left + box.width * half, box.top + box.height * half);
  if (hit !== null && node.contains(hit)) return null;
  return hit === null ? 'nothing' : (hit.getAttribute('data-testid') ?? hit.tagName.toLowerCase());
}

/** Throws unless the topmost element at the centre of the located element is that element or inside it. */
export async function expectTopmost(locator: TopmostLocator): Promise<void> {
  const cover = await locator.evaluate(coverName, HALF);
  if (cover !== null) throw new Error(`Tour target is not topmost at its press point; covered by ${cover}`);
}
