import { render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { TourProvider } from '../components/TourProvider';
import { TourMode } from '../enums/TourMode';
import { SESSION_KEY } from '../engine/tourSession';
import { fastTiming, testTheme, testTours } from './harness';

const ignoreRoute = (_route: string): void => undefined;
const rootPath = (): string => '/';

function providerWith(tours: typeof testTours): ReactElement {
  return (
    <TourProvider tours={tours} navigate={ignoreRoute} getPathname={rootPath} theme={testTheme} timing={fastTiming} user={null}>
      <h2>Payees</h2>
    </TourProvider>
  );
}

describe('TourProvider late tour resume', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('with a stored session whose tour arrives after mount, resumes that tour', async () => {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ tourId: 'payees', step: 1, mode: TourMode.Guide }));
    const view = render(providerWith([]));

    view.rerender(providerWith(testTours));

    expect(await screen.findByTestId('tour-caption')).toHaveAttribute('data-tour-id', 'payees');
  });
});
