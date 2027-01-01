import { render, screen } from '@testing-library/react';
import { StepAction } from '@dloizides/ui-tour';
import type { TourDeepLinkOptions } from '@dloizides/ui-tour';
import { AppTours } from './AppTours';
import type { AppThemeSource } from './toTourTheme';

interface RouterMock {
  routerSetParams: jest.Mock;
  held: { params: Record<string, string> };
}

const { routerSetParams, held } = jest.requireActual<RouterMock>('expo-router');
const theme: AppThemeSource = {
  colors: { background: 'ivory', surface: 'white', text: 'black', textSecondary: 'gray', border: 'silver' },
  palette: { primary: { '600': 'blue' } },
};
const tours = [{ id: 'payees', title: 'Payees', category: 'Payments', steps: [{ target: 'open-payees', text: 'Open it', action: StepAction.None }] }];

function open(address: string, link?: TourDeepLinkOptions): void {
  window.history.pushState({}, '', address);
  held.params = Object.fromEntries(new URLSearchParams(window.location.search));
  render(<AppTours tours={tours} translate={(key) => key} theme={theme} user={{ id: 'u1' }} link={link} />);
}

const runningTour = (): string | null => screen.getByTestId('tour-run-state').getAttribute('data-tour-run-tour');

describe('AppTours with link', () => {
  beforeEach(() => {
    sessionStorage.clear();
    routerSetParams.mockClear();
  });

  afterEach(() => window.history.pushState({}, '', '/'));

  it('with a tour in the address, starts it and clears the parameters the router holds', () => {
    open('/?tour=payees&mode=auto', { storageKey: 'k' });

    expect(runningTour()).toBe('payees');
    expect(routerSetParams.mock.calls).toEqual([[{ tour: undefined, mode: undefined }]]);
  });

  it('without the link option, leaves the address to the app', () => {
    open('/?tour=payees&mode=auto');

    expect([runningTour(), window.location.search, routerSetParams.mock.calls.length]).toEqual(['', '?tour=payees&mode=auto', 0]);
  });
});
