import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { TourMode } from '../enums/TourMode';
import { renderTour } from './harness';

describe('TourCaption Next in guide mode', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  it('on a click step not yet done, disables Next', async () => {
    const harness = renderTour();
    act(() => harness.tour().start('payees', TourMode.Guide));

    await screen.findByTestId('tour-ring');

    expect(screen.getByTestId('tour-next')).toBeDisabled();
    expect(harness.tour().awaitingAction).toBe(true);
  });

  it('on a click step not yet done, ArrowRight keeps the step', async () => {
    const harness = renderTour();
    act(() => harness.tour().start('payees', TourMode.Guide));
    await screen.findByTestId('tour-ring');

    fireEvent.keyDown(window, { key: 'ArrowRight' });

    expect(harness.tour().active?.step).toBe(0);
  });

  it('after the user clicks the target, advances and enables Next on the next step', async () => {
    const harness = renderTour();
    act(() => harness.tour().start('payees', TourMode.Guide));
    await screen.findByTestId('tour-ring');

    fireEvent.click(screen.getByTestId('open-payees'));

    expect(await screen.findByText('This is the payees list')).toBeInTheDocument();
    expect(screen.getByTestId('tour-next')).not.toBeDisabled();
  });

  it('in show mode once the step click is sent, does not block Next', async () => {
    const harness = renderTour();
    act(() => harness.tour().start('payees', TourMode.Show));

    const next = await screen.findByTestId('tour-next');

    await waitFor(() => expect(next).not.toBeDisabled());
    expect(harness.tour().awaitingAction).toBe(false);
  });
});
