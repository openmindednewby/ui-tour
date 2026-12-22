import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { TourMode } from '../enums/TourMode';
import { pause, renderTour } from './harness';

describe('TourCaption Next in show mode', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  it('on a click step with Next pressed before the click is sent, runs the click and never cancels it', async () => {
    const onPayees = jest.fn();
    const harness = renderTour({ onPayees });
    act(() => harness.tour().start('payees', TourMode.Show));

    fireEvent.click(screen.getByTestId('tour-next'));

    await waitFor(() => expect(onPayees).toHaveBeenCalledTimes(1));
    await act(() => pause(120));
    expect(screen.getByTestId('tour-text')).toHaveTextContent('Open the payees list');
  });

  it('on a click step once the click is sent, enables Next', async () => {
    const onPayees = jest.fn();
    const harness = renderTour({ onPayees });
    act(() => harness.tour().start('payees', TourMode.Show));

    await waitFor(() => expect(onPayees).toHaveBeenCalledTimes(1));

    await waitFor(() => expect(screen.getByTestId('tour-next')).not.toBeDisabled());
  });
});
