import { render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { StepAction } from '@dloizides/ui-tour';
import type { TourDeepLinkOptions, TourUser } from '@dloizides/ui-tour';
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

function app(link?: TourDeepLinkOptions, user: TourUser | null = { id: 'u1' }): ReactElement {
  return <AppTours tours={tours} translate={(key) => key} theme={theme} user={user} link={link} />;
}

function openAddress(address: string): void {
  window.history.pushState({}, '', address);
  held.params = Object.fromEntries(new URLSearchParams(window.location.search));
}

function open(address: string, link?: TourDeepLinkOptions): void {
  openAddress(address);
  render(app(link));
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

  it('without a storage key, keeps the link in the address until the user is there, then starts the tour', () => {
    openAddress('/?tour=payees&mode=auto');
    const view = render(app({}, null));
    const before = [window.location.search, routerSetParams.mock.calls.length];

    view.rerender(app({}));

    expect(before).toEqual(['?tour=payees&mode=auto', 0]);
    expect([runningTour(), window.location.search, routerSetParams.mock.calls.length]).toEqual(['payees', '', 1]);
  });

  it('with an unknown id that the app handles itself, leaves the parameters to the app', () => {
    open('/?tour=pick', {});

    expect([runningTour(), window.location.search, routerSetParams.mock.calls.length]).toEqual(['', '?tour=pick', 0]);
  });

  it('without the link option, leaves the address to the app', () => {
    open('/?tour=payees&mode=auto');

    expect([runningTour(), window.location.search, routerSetParams.mock.calls.length]).toEqual(['', '?tour=payees&mode=auto', 0]);
  });
});
