import { act, screen, waitFor } from '@testing-library/react';
import { TourMode } from '../enums/TourMode';
import { pause, renderTour } from './harness';

const features = { markBeforePressEnabled: true };
const timing = { cursorMs: 150, autoMs: 400 };

function captionTop(): string {
  return screen.getByTestId('tour-caption').style.top;
}

describe('TourOverlay target mark in auto mode', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  it('with the feature, rings the target before it presses', async () => {
    const onPayees = jest.fn();
    const harness = renderTour({ features, timing, onPayees });

    act(() => harness.tour().start('payees', TourMode.Auto));

    await screen.findByTestId('tour-ring');
    expect(onPayees).not.toHaveBeenCalled();
    await waitFor(() => expect(onPayees).toHaveBeenCalledTimes(1));
  });

  it('with the feature, keeps the caption in place after the press', async () => {
    const onPayees = jest.fn();
    const harness = renderTour({ features, timing, onPayees });
    act(() => harness.tour().start('payees', TourMode.Auto));
    await screen.findByTestId('tour-ring');
    const markedTop = captionTop();

    await waitFor(() => expect(onPayees).toHaveBeenCalledTimes(1));
    await act(() => pause(50));

    expect(captionTop()).toBe(markedTop);
  });

  it('without the feature, shows no ring before the press', async () => {
    const harness = renderTour({ timing });

    act(() => harness.tour().start('payees', TourMode.Auto));

    await screen.findByTestId('tour-cursor');
    expect(screen.queryByTestId('tour-ring')).toBeNull();
  });
});
