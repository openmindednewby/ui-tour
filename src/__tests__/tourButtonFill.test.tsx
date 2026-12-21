import { fireEvent, render, screen } from '@testing-library/react';
import { TourButton } from '../components/TourButton';
import type { TourTheme } from '../types';
import { testTheme } from './harness';

const PAINTED: TourTheme = { ...testTheme, accentHover: 'teal', accentPressed: 'navy' };

function renderButton(theme: TourTheme, props: { primary?: boolean; disabled?: boolean } = {}): HTMLElement {
  render(<TourButton label="Next" onPress={() => undefined} theme={theme} testID="next" primary {...props} />);
  return screen.getByTestId('next');
}

const lookOf = (button: HTMLElement): string[] => [button.style.backgroundColor, button.style.borderColor];

describe('TourButton fill', () => {
  it('with hover and pressed fills, takes each on the main button and returns to the accent', () => {
    const button = renderButton(PAINTED);
    const seen = [lookOf(button)];

    for (const move of [fireEvent.pointerEnter, fireEvent.pointerDown, fireEvent.pointerUp, fireEvent.pointerLeave]) {
      move(button);
      seen.push(lookOf(button));
    }

    expect(seen).toEqual([['darkorange', 'darkorange'], ['teal', 'teal'], ['navy', 'navy'], ['teal', 'teal'], ['darkorange', 'darkorange']]);
  });

  it('with only a hover fill, keeps it while pressed', () => {
    const button = renderButton({ ...testTheme, accentHover: 'teal' });

    fireEvent.pointerEnter(button);
    fireEvent.pointerDown(button);

    expect(lookOf(button)).toEqual(['teal', 'teal']);
  });

  it.each([
    ['a theme without the fills', testTheme, {}, 'darkorange'],
    ['a disabled button', PAINTED, { disabled: true }, 'darkorange'],
    ['a secondary button', PAINTED, { primary: false }, 'transparent'],
  ])('with %s, keeps its fill under the pointer and pressed', (_case, theme, props, expected) => {
    const button = renderButton(theme, props);

    fireEvent.pointerEnter(button);
    fireEvent.pointerDown(button);

    expect(lookOf(button)).toEqual([expected, 'darkorange']);
  });
});
