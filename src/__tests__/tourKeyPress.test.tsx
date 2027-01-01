import { act, screen } from '@testing-library/react';
import { pressKey } from '../dom/pressKey';
import { cursorArrived } from '../dom/cursorGate';
import { PressKey } from '../enums/PressKey';
import { TourMode } from '../enums/TourMode';
import { pause, renderTour } from './harness';

describe('TourProvider on an Escape the tour sends itself', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  it('with the key sent outside any dialog or menu, keeps the tour running', async () => {
    const harness = renderTour();
    act(() => harness.tour().start('payees', TourMode.Show));
    await screen.findByTestId('tour-text');

    cursorArrived({ x: 20, y: 20 });
    act(() => pressKey(document.body, PressKey.Escape));

    await act(() => pause(20));
    expect(screen.getByTestId('tour-text')).toBeInTheDocument();
  });
});
