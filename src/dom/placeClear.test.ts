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
