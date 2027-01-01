import { act, render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { TourDeepLink } from '../components/TourDeepLink';
import { TourPicker } from '../components/TourPicker';
import { TourProvider } from '../components/TourProvider';
import { useTour } from '../context/TourContext';
import type { TourContextValue } from '../context/TourContext';
import { TourLinkRefusal } from '../enums/TourLinkRefusal';
import { TourMode } from '../enums/TourMode';
import type { TourDeepLinkOptions } from '../hooks/useTourDeepLink';
import { buildTourLink, noteTourLink } from '../link';
import { listTourLinks } from '../engine/tourLink';
import { DEFAULT_WISH_KEEP_MS, takeTourWish } from '../engine/tourWish';
import type { TourUser } from '../types';
import { fastTiming, testTheme, testTours } from './harness';

const KEY = 'app-tour-link';
const USER: TourUser = { id: 'u1' };
const HTML_ID = '<img src=x onerror=alert(1)>';
let engine: TourContextValue;

function Watch(): null {
  engine = useTour();
  return null;
}

function tree(options: TourDeepLinkOptions, user: TourUser | null = USER): ReactElement {
  return (
    <TourProvider tours={testTours} navigate={jest.fn()} getPathname={() => '/'} theme={testTheme} timing={fastTiming} user={user}>
      <TourDeepLink storageKey={KEY} {...options} />
      <TourPicker />
      <Watch />
    </TourProvider>
  );
}

function openLink(address: string): void {
  window.history.pushState({ kept: true }, '', address);
  noteTourLink(KEY);
}

const addressNow = (): string => `${window.location.pathname}${window.location.search}${window.location.hash}`;
const playing = (): string | null => (engine.active === null ? null : `${engine.active.tourId} ${engine.active.mode}`);

beforeEach(() => sessionStorage.clear());

afterEach(() => {
  jest.restoreAllMocks();
  window.history.pushState({}, '', '/');
});

describe('noteTourLink', () => {
  it('with a tour in the address, takes only tour and mode out and adds no history entry', () => {
    window.history.pushState({ kept: true }, '', '/?a=1&tour=payees&mode=show&b=2#here');
    const entries = window.history.length;

    noteTourLink(KEY);

    expect([addressNow(), window.history.length, window.history.state]).toEqual(['/?a=1&b=2#here', entries, { kept: true }]);
  });

  it('on a path that starts with two slashes, cleans the address without an error', () => {
    window.history.pushState({}, '', `${window.location.origin}//evil.example/x?tour=payees`);

    noteTourLink(KEY);

    expect(window.location.href).toBe(`${window.location.origin}//evil.example/x`);
  });

  it('without a tour, leaves the address and keeps nothing', () => {
    openLink('/help?mode=dark');

    expect([addressNow(), takeTourWish(KEY)]).toEqual(['/help?mode=dark', null]);
  });

  it('with a blocked storage, still gives the tour once', () => {
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
    openLink('/?tour=payees');

    const taken = [takeTourWish(KEY), takeTourWish(KEY)];

    expect(taken).toEqual([{ tourId: 'payees', mode: null }, null]);
  });
});

describe('takeTourWish', () => {
  it.each([
    ['at the time limit, gives the tour', DEFAULT_WISH_KEEP_MS, { tourId: 'payees', mode: 'show' }],
    ['after the time limit, gives nothing', DEFAULT_WISH_KEEP_MS + 1, null],
  ])('%s', (_what, age, expected) => {
    openLink('/?tour=payees&mode=show');
    const now = Date.now();
    jest.spyOn(Date, 'now').mockReturnValue(now + age);
    const noted = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as object;
    sessionStorage.setItem(KEY, JSON.stringify({ ...noted, at: now }));

    const taken = takeTourWish(KEY);

    expect(taken).toEqual(expected);
  });

  it.each(['{', '5', 'null', '{"tourId":7,"at":1}'])('with the stored text %s, gives nothing', (stored) => {
    sessionStorage.setItem(KEY, stored);

    const taken = takeTourWish(KEY);

    expect(taken).toBeNull();
  });
});

describe('TourDeepLink with a storage key', () => {
  it('after the address was cleaned and a user signed in, starts the tour', () => {
    openLink('/?tour=payees&mode=show');
    const view = render(tree({}, null));
    const before = playing();

    view.rerender(tree({}));

    expect([before, playing()]).toEqual([null, 'payees show']);
  });

  it('while the app is not ready, waits', () => {
    openLink('/?tour=payees');
    const view = render(tree({ ready: false }));
    const before = playing();

    view.rerender(tree({ ready: true }));

    expect([before, playing()]).toEqual([null, 'payees guide']);
  });

  it('once used, does not start the tour again after a reload', () => {
    openLink('/?tour=payees');
    render(tree({})).unmount();
    sessionStorage.removeItem('__tour-state');

    render(tree({}));

    expect(playing()).toBeNull();
  });

  it.each([
    ['without a mode, starts in the default mode', '/?tour=payees', 'payees auto'],
    ['with an unknown mode, starts in the default mode', '/?tour=payees&mode=fast', 'payees auto'],
  ])('%s', (_what, address, expected) => {
    openLink(address);

    render(tree({ defaultMode: TourMode.Auto }));

    expect(playing()).toBe(expected);
  });

  it('when a link may not start by itself, opens the list at that tour with the focus on its button', () => {
    openLink('/?tour=missing&mode=show');

    render(tree({ mayAutoStart: () => false }));

    expect(playing()).toBeNull();
    expect(screen.getByTestId('tour-start-missing-show')).toHaveFocus();
  });

  it.each([
    ['an unknown id', 'no-such-tour', TourLinkRefusal.Unknown],
    ['HTML as id', HTML_ID, TourLinkRefusal.Unknown],
    ['an address as id', 'https://evil.example/', TourLinkRefusal.Unknown],
    ['a tour that is not available', 'payees', TourLinkRefusal.Unavailable],
  ])('with %s, starts nothing, says why and opens the list', (_what, id, reason) => {
    const onRefused = jest.fn(() => 'Why not.');
    openLink(`/?tour=${encodeURIComponent(id)}`);

    render(tree({ onRefused, isAvailable: () => false }));

    expect(onRefused.mock.calls).toEqual([[id, reason]]);
    expect([playing(), screen.getByTestId('tour-picker-notice').textContent, addressNow()]).toEqual([null, 'Why not.', '/']);
    expect(screen.getByTestId('tour-picker')).toHaveAccessibleDescription('Why not.');
  });
});

describe('the tour list after a link', () => {
  it.each([
    ['of a tour it showed', '/?tour=missing'],
    ['of a refused tour', '/?tour=no-such-tour'],
  ])('%s, when opened again by hand, starts at the search without a notice', (_what, address) => {
    openLink(address);
    render(tree({ mayAutoStart: () => false, onRefused: () => 'Why not.' }));
    act(() => engine.closePicker());

    act(() => engine.openPicker());

    expect(screen.getByTestId('tour-picker-search')).toHaveFocus();
    expect(screen.queryByTestId('tour-picker-notice')).toBeNull();
  });
});

describe('links as data', () => {
  it('buildTourLink with other parameters and a special id, keeps them and encodes the id', () => {
    const link = buildTourLink('https://app.example.com/?a=1', 'x&y', TourMode.Show);

    expect(link).toBe('https://app.example.com/?a=1&tour=x%26y&mode=show');
  });

  it('listTourLinks gives id, title and group of each tour', () => {
    const list = listTourLinks(testTours.slice(0, 1));

    expect(list).toEqual([{ id: 'payees', title: 'Payees tour', group: 'Payments' }]);
  });
});
