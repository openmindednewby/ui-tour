import { placeCaption } from './placement';

const viewport = { width: 390, height: 844 };
const size = { width: 300, height: 120 };

describe('placeCaption', () => {
  it('with room below the target, places the caption under it', () => {
    const rect = { left: 40, top: 100, width: 100, height: 40 };

    const position = placeCaption(rect, size, viewport);

    expect(position).toEqual({ left: 12, top: 156 });
  });

  it('with no room below the target, places the caption above it', () => {
    const rect = { left: 40, top: 700, width: 100, height: 40 };

    const position = placeCaption(rect, size, viewport);

    expect(position.top).toBe(564);
  });

  it('with no target, centres the caption at the bottom', () => {
    const rect = null;

    const position = placeCaption(rect, size, viewport);

    expect(position).toEqual({ left: 45, top: 700 });
  });

  it('with a tall caption and no room above or below the target, keeps the whole caption inside the viewport', () => {
    const rect = { left: 40, top: 200, width: 100, height: 40 };

    const position = placeCaption(rect, { width: 300, height: 600 }, { width: 360, height: 640 });

    expect(position.top).toBeGreaterThanOrEqual(12);
    expect(position.top + 600).toBeLessThanOrEqual(640);
  });

  it('with no target and a caption taller than the viewport, pins the caption top on screen', () => {
    const rect = null;

    const position = placeCaption(rect, { width: 300, height: 700 }, { width: 360, height: 640 });

    expect(position).toEqual({ left: 30, top: 12 });
  });

  it('with a caption wider than the viewport, pins the caption left on screen', () => {
    const rect = { left: 40, top: 100, width: 100, height: 40 };

    const position = placeCaption(rect, { width: 400, height: 120 }, { width: 360, height: 640 });

    expect(position.left).toBe(12);
  });
});
