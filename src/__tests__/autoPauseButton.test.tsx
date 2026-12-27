import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { TourMode } from '../enums/TourMode';
import { pause, renderTour } from './harness';

const features = { pauseButtonEnabled: true };
const slowCursor = { cursorMs: 80 };

describe('TourCaption pause button', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  it('without the feature, shows no pause button in auto mode', () => {
    const harness = renderTour();

    act(() => harness.tour().start('payees', TourMode.Auto));

    expect(screen.queryByTestId('tour-pause')).toBeNull();
  });

  it('in show mode, shows no pause button', () => {
    const harness = renderTour({ features });

    act(() => harness.tour().start('payees', TourMode.Show));

    expect(screen.queryByTestId('tour-pause')).toBeNull();
  });

  it('when pressed and pressed again, holds the step and then goes on', async () => {
    const harness = renderTour({ features, labels: { pause: 'Hold', resume: 'Carry on' } });
    act(() => harness.tour().start('payees', TourMode.Auto));

    fireEvent.click(screen.getByRole('button', { name: 'Hold' }));
    await act(() => pause(200));
    const heldText = screen.getByTestId('tour-text').textContent;
    fireEvent.click(screen.getByRole('button', { name: 'Carry on' }));

    expect(heldText).toBe('Open the payees list');
    expect(await screen.findByText('This is the payees list')).toBeInTheDocument();
  });

  it('when paused before the press, presses only after Continue', async () => {
    const onPayees = jest.fn();
    const harness = renderTour({ features, onPayees, timing: slowCursor });
    act(() => harness.tour().start('payees', TourMode.Auto));

    fireEvent.click(screen.getByTestId('tour-pause'));
    await screen.findByTestId('tour-cursor');
    await act(() => pause(250));
    const pressesWhilePaused = onPayees.mock.calls.length;
    fireEvent.click(screen.getByTestId('tour-pause'));

    await waitFor(() => expect(onPayees).toHaveBeenCalledTimes(1));
    expect(pressesWhilePaused).toBe(0);
  });

  it('when paused before the press, blocks Next so the press is not lost', async () => {
    const harness = renderTour({ features, timing: slowCursor });
    act(() => harness.tour().start('payees', TourMode.Auto));

    fireEvent.click(screen.getByTestId('tour-pause'));

    await screen.findByTestId('tour-cursor');
    expect(screen.getByTestId('tour-next')).toBeDisabled();
  });

  it('when ended while paused before typing, leaves the field alone', async () => {
    const harness = renderTour({ features, timing: slowCursor });
    act(() => harness.tour().start('payees', TourMode.Auto));
    act(() => {
      harness.tour().next();
      harness.tour().next();
    });
    fireEvent.click(screen.getByTestId('tour-pause'));
    await screen.findByText('Type a name');
    await screen.findByTestId('tour-cursor');

    fireEvent.click(screen.getByTestId('tour-end'));

    await act(() => pause(250));
    expect(screen.getByLabelText('Payee name')).toHaveValue('');
  });

  it('when Space is pressed on a caption button, leaves the key to that button', () => {
    const harness = renderTour({ features });
    act(() => harness.tour().start('payees', TourMode.Auto));

    const notPrevented = fireEvent.keyDown(screen.getByTestId('tour-end'), { key: ' ' });

    expect(notPrevented).toBe(true);
    expect(harness.tour().paused).toBe(false);
  });
});
