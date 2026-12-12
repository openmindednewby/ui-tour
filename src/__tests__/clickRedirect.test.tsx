import { act, screen } from '@testing-library/react';
import { TourMode } from '../enums/TourMode';
import { renderTour } from './harness';
import type { Harness } from './harness';

describe('TourProvider click step that redirects', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  it('in auto mode when the click remounts the app on a redirect, clicks once and advances', async () => {
    let clicks = 0;
    let harness: Harness | null = null;
    const onPayees = (): void => {
      clicks += 1;
      if (clicks > 1) return;
      setTimeout(() => act(() => {
        harness?.unmount();
        harness = renderTour({ onPayees });
      }), 0);
    };
    harness = renderTour({ onPayees });

    act(() => harness?.tour().start('payees', TourMode.Auto));

    expect(await screen.findByText('This is the payees list')).toBeInTheDocument();
    expect(clicks).toBe(1);
  });

  it('in show mode after going back to a clicked step, clicks it again', async () => {
    let clicks = 0;
    const harness = renderTour({ onPayees: () => { clicks += 1; } });
    act(() => harness.tour().start('payees', TourMode.Show));
    await screen.findByText('Open the payees list');
    act(() => harness.tour().next());
    await screen.findByText('This is the payees list');

    act(() => harness.tour().back());

    await screen.findByText('Open the payees list');
    await act(() => new Promise((resolve) => setTimeout(resolve, 30)));
    expect(clicks).toBe(2);
  });
});
