import { menuAnchor } from './menuAnchor';

const MENU_MIN = 220;

describe('menuAnchor', () => {
  it('with a trigger near the right edge at 1280, aligns the right edges and sits just below', () => {
    const trigger = { x: 1180, y: 10, width: 60, height: 44 };

    const anchor = menuAnchor(trigger, 1280, MENU_MIN);

    expect(anchor).toEqual({ top: 58, right: 40, maxWidth: 1264 });
  });

  it('with a trigger flush to the right edge, keeps an 8 px margin', () => {
    const trigger = { x: 320, y: 0, width: 40, height: 44 };

    const anchor = menuAnchor(trigger, 360, MENU_MIN);

    expect(anchor.right).toBe(8);
  });

  it('with a trigger too far left for the menu width at 360, shifts the menu right to stay on screen', () => {
    const trigger = { x: 20, y: 0, width: 50, height: 44 };

    const anchor = menuAnchor(trigger, 360, MENU_MIN);

    expect(anchor.right).toBe(132);
  });
});
