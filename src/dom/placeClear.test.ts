import type { TargetRect } from '../types';
import { placeClear } from './placeClear';
import type { CaptionSpot, Size } from './placement';

const phone: Size = { width: 360, height: 640 };
const desktop: Size = { width: 1280, height: 800 };

function overlaps(spot: CaptionSpot, size: Size, rect: TargetRect): boolean {
  const height = Math.min(size.height, spot.maxHeight ?? size.height);
  const apartX = spot.left + size.width <= rect.left || spot.left >= rect.left + rect.width;
  const apartY = spot.top + height <= rect.top || spot.top >= rect.top + rect.height;
  return !apartX && !apartY;
}

describe('placeClear', () => {
  it('with room below the target, places the caption under it', () => {
    const rect = { left: 40, top: 100, width: 100, height: 40 };

    const spot = placeClear(rect, { width: 300, height: 120 }, phone);

    expect(spot).toEqual({ left: 12, top: 156 });
  });

  it('with a tall target and room only beside it, places the caption beside it', () => {
    const rect = { left: 40, top: 60, width: 500, height: 680 };
    const size = { width: 440, height: 160 };

    const spot = placeClear(rect, size, desktop);

    expect(overlaps(spot, size, rect)).toBe(false);
    expect(spot.left).toBe(556);
  });

  it('with no side that holds the whole caption, makes it shorter instead of covering the target', () => {
    const rect = { left: 20, top: 290, width: 320, height: 44 };
    const size = { width: 336, height: 330 };

    const spot = placeClear(rect, size, phone);

    expect(overlaps(spot, size, rect)).toBe(false);
    expect(spot.top + (spot.maxHeight ?? size.height)).toBeLessThanOrEqual(phone.height);
  });

  it('with a target that fills the window, keeps the caption on screen', () => {
    const rect = { left: 0, top: 0, width: 360, height: 640 };
    const size = { width: 336, height: 200 };

    const spot = placeClear(rect, size, phone);

    expect(spot.top).toBeGreaterThanOrEqual(0);
    expect(spot.top + size.height).toBeLessThanOrEqual(phone.height);
  });
});

describe('placeClear side order', () => {
  it('with room on every side, places the caption above the target', () => {
    const rect = { left: 500, top: 400, width: 100, height: 40 };

    const spot = placeClear(rect, { width: 200, height: 100 }, desktop);

    expect(spot).toEqual({ left: 450, top: 284 });
  });

  it('with room only to the left and right, places the caption left of the target', () => {
    const rect = { left: 600, top: 20, width: 100, height: 760 };

    const spot = placeClear(rect, { width: 300, height: 100 }, desktop);

    expect(spot).toEqual({ left: 284, top: 350 });
  });

  it('with room only to the right, places the caption right of the target', () => {
    const rect = { left: 100, top: 20, width: 100, height: 760 };

    const spot = placeClear(rect, { width: 300, height: 100 }, desktop);

    expect(spot).toEqual({ left: 216, top: 350 });
  });

  it('with the same target laid out again, gives the same spot every time', () => {
    const rect = { left: 40, top: 300, width: 200, height: 44 };
    const size = { width: 336, height: 180 };

    const spots = Array.from({ length: 5 }, () => placeClear(rect, size, phone));

    expect(new Set(spots.map((spot) => JSON.stringify(spot))).size).toBe(1);
  });

  it('with targets all over a phone screen, never covers the target', () => {
    const size = { width: 336, height: 220 };
    const rects = Array.from({ length: 15 }, (_, row) => Array.from({ length: 5 }, (__, col) => ({ left: col * 60, top: row * 40, width: 60, height: 44 }))).flat();

    const covering = rects.filter((rect) => overlaps(placeClear(rect, size, phone), size, rect));

    expect(covering).toEqual([]);
  });
});
