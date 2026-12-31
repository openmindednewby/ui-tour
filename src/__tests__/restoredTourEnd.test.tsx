import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { TourProvider } from '../components/TourProvider';
import { TourMode } from '../enums/TourMode';
import { SESSION_KEY } from '../engine/tourSession';
import { fastTiming, testTheme, testTours } from './harness';

const ignoreRoute = (_route: string): void => undefined;
const rootPath = (): string => '/';
const savedPayees = JSON.stringify({ tourId: 'payees', step: 1, mode: TourMode.Guide });

function providerWith(tours: typeof testTours): ReactElement {
  return (
    <TourProvider tours={tours} navigate={ignoreRoute} getPathname={rootPath} theme={testTheme} timing={fastTiming} user={null}>
      <h2>Payees</h2>
    </TourProvider>
  );
}

describe('TourProvider end of a restored tour', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  it('with a tour restored at mount, End clears the saved state and a remount starts nothing', async () => {
    sessionStorage.setItem(SESSION_KEY, savedPayees);
    const view = render(providerWith(testTours));
    await screen.findByTestId('tour-caption');

    fireEvent.click(screen.getByTestId('tour-end'));

    await waitFor(() => expect(screen.queryByTestId('tour-caption')).toBeNull());
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
    view.unmount();
    render(providerWith(testTours));
    expect(screen.queryByTestId('tour-caption')).toBeNull();
  });

  it('with a tour restored after its tours arrive, End clears the saved state and a remount starts nothing', async () => {
    sessionStorage.setItem(SESSION_KEY, savedPayees);
    const view = render(providerWith([]));
    view.rerender(providerWith(testTours));
    await screen.findByTestId('tour-caption');

    fireEvent.click(screen.getByTestId('tour-end'));

    await waitFor(() => expect(screen.queryByTestId('tour-caption')).toBeNull());
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
    view.rerender(providerWith([...testTours]));
    view.unmount();
    render(providerWith(testTours));
    expect(screen.queryByTestId('tour-caption')).toBeNull();
  });

  it('with a restored tour on its last step, finishing clears the saved state and a remount starts nothing', async () => {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ tourId: 'missing', step: 3, mode: TourMode.Show }));
    const view = render(providerWith(testTours));
    await screen.findByTestId('tour-caption');

    fireEvent.click(screen.getByTestId('tour-next'));

    await waitFor(() => expect(screen.queryByTestId('tour-caption')).toBeNull());
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
    view.unmount();
    render(providerWith(testTours));
    expect(screen.queryByTestId('tour-caption')).toBeNull();
  });
});
