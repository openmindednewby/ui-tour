import { isLeftCorner, isTopCorner, OfferCorner } from '../enums/OfferCorner';

export interface DockBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface DockSize {
  width: number;
  height: number;
}

export interface DockSpace {
  viewport: DockSize;
  edge: number;
  bottomInset: number;
}

const CORNERS: readonly OfferCorner[] = [OfferCorner.BottomRight, OfferCorner.BottomLeft, OfferCorner.TopRight, OfferCorner.TopLeft];

function cornerBox(corner: OfferCorner, size: DockSize, space: DockSpace): DockBox {
  const left = isLeftCorner(corner) ? space.edge : space.viewport.width - space.edge - size.width;
  const top = isTopCorner(corner) ? space.edge : space.viewport.height - space.edge - space.bottomInset - size.height;
  return { left, top, right: left + size.width, bottom: top + size.height };
}

function overlapArea(a: DockBox, b: DockBox): number {
  const width = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const height = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return width > 0 && height > 0 ? width * height : 0;
}

/** The first corner whose card box covers no page control; the least covering corner when every corner covers one. */
export function pickOfferCorner(size: DockSize, space: DockSpace, blockers: readonly DockBox[]): OfferCorner {
  const scored = CORNERS.map((corner) => {
    const box = cornerBox(corner, size, space);
    return { corner, covered: blockers.reduce((sum, blocker) => sum + overlapArea(box, blocker), 0) };
  });
  return scored.reduce((best, next) => (next.covered < best.covered ? next : best)).corner;
}
