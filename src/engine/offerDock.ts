import { OFFER_CARD_MIN_VIEWPORT, OFFER_EDGE } from '../constants';
import { OfferDockMode } from '../enums/OfferDockMode';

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

export interface DockSpot {
  right: number;
  bottom: number;
}

export interface OfferDock {
  mode: OfferDockMode;
  spot: DockSpot | null;
}

const SLIDE_STEP = 24;

function slide(from: number, to: number): number[] {
  const positions: number[] = [];
  for (let at = from; at >= to; at -= SLIDE_STEP) positions.push(at);
  return positions;
}

function candidateBoxes(size: DockSize, space: DockSpace): DockBox[] {
  const maxLeft = space.viewport.width - space.edge - size.width;
  const maxTop = space.viewport.height - space.edge - space.bottomInset - size.height;
  const box = (left: number, top: number): DockBox => ({ left, top, right: left + size.width, bottom: top + size.height });
  return [
    ...slide(maxLeft, space.edge).map((left) => box(left, maxTop)),
    ...slide(maxTop, space.edge).map((top) => box(maxLeft, top)),
    ...slide(maxLeft, space.edge).map((left) => box(left, space.edge)),
    ...slide(maxTop, space.edge).map((top) => box(space.edge, top)),
  ];
}

function overlaps(a: DockBox, b: DockBox): boolean {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}

/** The first spot along the bottom, right, top then left edge, from bottom-right, where a box of `size` covers no blocker; null when none is free. */
export function findOfferSpot(size: DockSize, space: DockSpace, blockers: readonly DockBox[]): DockSpot | null {
  const free = candidateBoxes(size, space).find((box) => blockers.every((blocker) => !overlaps(box, blocker)));
  return free === undefined ? null : { right: space.viewport.width - free.right, bottom: space.viewport.height - free.bottom };
}

function fitsCard(viewportWidth: number): boolean {
  return viewportWidth >= OFFER_CARD_MIN_VIEWPORT;
}

/** The offer before the page is measured: the full card, or the chip in the corner on a narrow page. */
export function initialOfferDock(viewportWidth: number, bottomInset: number): OfferDock {
  if (fitsCard(viewportWidth)) return { mode: OfferDockMode.Card, spot: null };
  return { mode: OfferDockMode.Chip, spot: { right: OFFER_EDGE, bottom: OFFER_EDGE + bottomInset } };
}

/** The full card where the page is wide enough and it fits clear of every blocker, else the compact chip, else hidden. */
export function pickOfferDock(card: DockSize, chip: DockSize, space: DockSpace, blockers: readonly DockBox[]): OfferDock {
  const cardSpot = fitsCard(space.viewport.width) ? findOfferSpot(card, space, blockers) : null;
  if (cardSpot !== null) return { mode: OfferDockMode.Card, spot: cardSpot };
  const chipSpot = findOfferSpot(chip, space, blockers);
  return chipSpot === null ? { mode: OfferDockMode.Hidden, spot: null } : { mode: OfferDockMode.Chip, spot: chipSpot };
}
