import { OfferDockMode } from '../enums/OfferDockMode';
import { findOfferSpot, pickOfferDock } from './offerDock';

const CARD = { width: 360, height: 160 };
const CHIP = { width: 300, height: 44 };
const SPACE = { viewport: { width: 1280, height: 720 }, edge: 12, bottomInset: 0 };

describe('findOfferSpot', () => {
  it('with no controls on the page, docks bottom-right at the edge gap', () => {
    const blockers: never[] = [];

    const spot = findOfferSpot(CARD, SPACE, blockers);

    expect(spot).toEqual({ right: 12, bottom: 12 });
  });

  it('with a control under the bottom-right corner, slides left along the bottom until the card clears it', () => {
    const blockers = [{ left: 1100, top: 640, right: 1200, bottom: 684 }];

    const spot = findOfferSpot(CARD, SPACE, blockers);

    expect(spot).toEqual({ right: 1280 - 1100, bottom: 12 });
  });

  it('with a bottom inset, lifts the bottom row above the inset', () => {
    const blockers = [{ left: 1100, top: 670, right: 1200, bottom: 714 }];

    const spot = findOfferSpot(CARD, { ...SPACE, bottomInset: 60 }, blockers);

    expect(spot).toEqual({ right: 12, bottom: 72 });
  });

  it('with controls covering the whole page, finds no spot', () => {
    const blockers = [{ left: 0, top: 0, right: 1280, bottom: 720 }];

    const spot = findOfferSpot(CARD, SPACE, blockers);

    expect(spot).toBeNull();
  });
});

describe('pickOfferDock', () => {
  it('with room for the card, docks the full card', () => {
    const blockers: never[] = [];

    const dock = pickOfferDock(CARD, CHIP, SPACE, blockers);

    expect(dock.mode).toBe(OfferDockMode.Card);
  });

  it('with room only for a 44 px strip at the bottom, docks the chip', () => {
    const blockers = [{ left: 0, top: 0, right: 1280, bottom: 600 }];

    const dock = pickOfferDock(CARD, CHIP, SPACE, blockers);

    expect(dock).toEqual({ mode: OfferDockMode.Chip, spot: { right: 12, bottom: 12 } });
  });

  it('with no room even for the chip, hides the offer', () => {
    const blockers = [{ left: 0, top: 0, right: 1280, bottom: 720 }];

    const dock = pickOfferDock(CARD, CHIP, SPACE, blockers);

    expect(dock).toEqual({ mode: OfferDockMode.Hidden, spot: null });
  });
});
