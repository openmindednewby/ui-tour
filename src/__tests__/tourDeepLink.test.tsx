import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { TourDeepLink } from '../components/TourDeepLink';
import { TourProvider } from '../components/TourProvider';
import { TourEventType } from '../enums/TourEventType';
import { TourMode } from '../enums/TourMode';
import type { Tour, TourEvent, TourUser } from '../types';
import { fastTiming, testTheme, testTours } from './harness';

const SIGNED_IN: TourUser = { id: 'u-link' };
const rootPath = (): string => '/';
const ignoreRoute = (_route: string): void => undefined;

const writeTours: Tour[] = testTours.map((tour) => (tour.id === 'danger' ? { ...tour, allowSave: true } : tour));

function tree(user: TourUser | null, onEvent: (event: TourEvent) => void, modes?: readonly TourMode[]): ReactElement {
  return (
    <TourProvider tours={testTours} navigate={ignoreRoute} getPathname={rootPath} theme={testTheme} timing={fastTiming} user={user} onEvent={onEvent} modes={modes}>
      <TourDeepLink />
    </TourProvider>
  );
}

function writeTree(onEvent: (event: TourEvent) => void, modes?: readonly TourMode[], testTenant = false): ReactElement {
  return (
    <TourProvider tours={writeTours} navigate={ignoreRoute} getPathname={rootPath} theme={testTheme} timing={fastTiming} user={SIGNED_IN} onEvent={onEvent} modes={modes} allowWrites testTenant={testTenant}>
      <TourDeepLink />
    </TourProvider>
  );
}

function starts(onEvent: jest.Mock): unknown[] {
  return onEvent.mock.calls.map(([event]) => event).filter((event: TourEvent) => event.type === TourEventType.Start);
}

describe('TourDeepLink', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  afterEach(() => {
    window.history.pushState({}, '', '/');
  });

  it('with ?tour=<id>&mode=auto and a signed-in user, starts that tour in auto', () => {
    window.history.pushState({}, '', '/applicants?tour=danger&mode=auto');
    const onEvent = jest.fn();

    render(tree(SIGNED_IN, onEvent));

    expect(starts(onEvent)).toEqual([{ type: TourEventType.Start, tourId: 'danger', mode: TourMode.Auto }]);
  });

  it('with ?tour=<id> and no mode, starts that tour in the first offered mode', () => {
    window.history.pushState({}, '', '/?tour=danger');
    const onEvent = jest.fn();

    render(tree(SIGNED_IN, onEvent, [TourMode.Show, TourMode.Auto]));

    expect(starts(onEvent)).toEqual([{ type: TourEventType.Start, tourId: 'danger', mode: TourMode.Show }]);
  });

  it('with a mode the app does not offer, starts in the first offered mode', () => {
    window.history.pushState({}, '', '/?tour=danger&mode=auto');
    const onEvent = jest.fn();

    render(tree(SIGNED_IN, onEvent, [TourMode.Guide]));

    expect(starts(onEvent)).toEqual([{ type: TourEventType.Start, tourId: 'danger', mode: TourMode.Guide }]);
  });

  it('before sign-in, waits and starts the tour once the user signs in', () => {
    window.history.pushState({}, '', '/?tour=danger&mode=auto');
    const onEvent = jest.fn();
    const view = render(tree(null, onEvent));
    const beforeSignIn = starts(onEvent).length;

    view.rerender(tree(SIGNED_IN, onEvent));

    expect(beforeSignIn).toBe(0);
    expect(starts(onEvent)).toEqual([{ type: TourEventType.Start, tourId: 'danger', mode: TourMode.Auto }]);
  });

  it('with an unknown tour id, starts nothing and keeps the URL', () => {
    window.history.pushState({}, '', '/?tour=pick');
    const onEvent = jest.fn();

    render(tree(SIGNED_IN, onEvent));

    expect(starts(onEvent)).toEqual([]);
    expect(window.location.search).toBe('?tour=pick');
  });

  it('after starting, removes tour and mode from the URL and keeps the other parameters', () => {
    window.history.pushState({}, '', '/applicants?waiting=review&tour=danger&mode=auto');
    const onEvent = jest.fn();
    const view = render(tree(SIGNED_IN, onEvent));

    view.rerender(tree({ id: 'u-other' }, onEvent));

    expect(window.location.pathname + window.location.search).toBe('/applicants?waiting=review');
    expect(starts(onEvent)).toHaveLength(1);
  });

  it('with mode=auto on a tour that may write, starts it in guide instead of auto', () => {
    window.history.pushState({}, '', '/?tour=danger&mode=auto');
    const onEvent = jest.fn();

    render(writeTree(onEvent));

    expect(starts(onEvent)).toEqual([{ type: TourEventType.Start, tourId: 'danger', mode: TourMode.Guide }]);
  });

  it('with mode=auto on a tour that may write and no guide offered, starts it in show', () => {
    window.history.pushState({}, '', '/?tour=danger&mode=auto');
    const onEvent = jest.fn();

    render(writeTree(onEvent, [TourMode.Auto, TourMode.Show]));

    expect(starts(onEvent)).toEqual([{ type: TourEventType.Start, tourId: 'danger', mode: TourMode.Show }]);
  });

  it('with mode=auto on a tour that may write and only auto offered, starts nothing', () => {
    window.history.pushState({}, '', '/?tour=danger&mode=auto');
    const onEvent = jest.fn();

    render(writeTree(onEvent, [TourMode.Auto]));

    expect(starts(onEvent)).toEqual([]);
  });

  it('with mode=auto on a read-only tour while writes are allowed, still starts it in auto', () => {
    window.history.pushState({}, '', '/?tour=payees&mode=auto');
    const onEvent = jest.fn();

    render(writeTree(onEvent));

    expect(starts(onEvent)).toEqual([{ type: TourEventType.Start, tourId: 'payees', mode: TourMode.Auto }]);
  });

  it('with mode=auto on a saving tour and a test tenant from the provider, starts it in auto', () => {
    window.history.pushState({}, '', '/?tour=danger&mode=auto');
    const onEvent = jest.fn();

    render(writeTree(onEvent, undefined, true));

    expect(starts(onEvent)).toEqual([{ type: TourEventType.Start, tourId: 'danger', mode: TourMode.Auto }]);
  });

  it('with mode=auto on a saving tour and a real tenant, starts it in guide', () => {
    window.history.pushState({}, '', '/?tour=danger&mode=auto');
    const onEvent = jest.fn();

    render(writeTree(onEvent, undefined, false));

    expect(starts(onEvent)).toEqual([{ type: TourEventType.Start, tourId: 'danger', mode: TourMode.Guide }]);
  });

  it('with testTenant asked for in the URL on a real tenant, still starts the saving tour in guide', () => {
    window.history.pushState({}, '', '/?tour=danger&mode=auto&testTenant=true&test-tenant=1');
    const onEvent = jest.fn();

    render(writeTree(onEvent));

    expect(starts(onEvent)).toEqual([{ type: TourEventType.Start, tourId: 'danger', mode: TourMode.Guide }]);
  });
});
