import { revealStyle } from './menuReveal';

describe('revealStyle', () => {
  it('with the menu not yet placed, hides the menu and its pointer events', () => {
    const style = revealStyle(false);

    expect(style).toEqual({ opacity: 0, pointerEvents: 'none' });
  });

  it('with the menu placed, adds no hiding style', () => {
    const style = revealStyle(true);

    expect(style).toBeNull();
  });
});
