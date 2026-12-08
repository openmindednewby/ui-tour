import { OfferCorner } from '../enums/OfferCorner';
import { pickOfferCorner } from './offerDock';

const SIZE = { width: 360, height: 160 };
const SPACE = { viewport: { width: 1280, height: 720 }, edge: 12, bottomInset: 0 };

describe('pickOfferCorner', () => {
  it('with no controls on the page, docks bottom-right', () => {
    const blockers: never[] = [];

    const corner = pickOfferCorner(SIZE, SPACE, blockers);

    expect(corner).toBe(OfferCorner.BottomRight);
  });

  it('with a control under the bottom-right card, docks bottom-left', () => {
    const blockers = [{ left: 1100, top: 640, right: 1200, bottom: 684 }];

    const corner = pickOfferCorner(SIZE, SPACE, blockers);

    expect(corner).toBe(OfferCorner.BottomLeft);
  });

  it('with controls under both bottom corners, docks top-right', () => {
    const blockers = [{ left: 1100, top: 640, right: 1200, bottom: 684 }, { left: 20, top: 640, right: 120, bottom: 684 }];

    const corner = pickOfferCorner(SIZE, SPACE, blockers);

    expect(corner).toBe(OfferCorner.TopRight);
  });

  it('with controls under every corner, docks where the least control area is covered', () => {
    const blockers = [
      { left: 900, top: 548, right: 1268, bottom: 708 },
      { left: 12, top: 548, right: 372, bottom: 708 },
      { left: 908, top: 12, right: 1268, bottom: 172 },
      { left: 300, top: 150, right: 372, bottom: 172 },
    ];

    const corner = pickOfferCorner(SIZE, SPACE, blockers);

    expect(corner).toBe(OfferCorner.TopLeft);
  });

  it('with a bottom inset, measures the bottom corners above the inset', () => {
    const blockers = [{ left: 1100, top: 670, right: 1200, bottom: 714 }];

    const corner = pickOfferCorner(SIZE, { ...SPACE, bottomInset: 60 }, blockers);

    expect(corner).toBe(OfferCorner.BottomRight);
  });
});
