import { render, screen } from '@testing-library/react';
import { TourProvider } from '../components/TourProvider';
import { StepAction } from '../enums/StepAction';
import { TourMode } from '../enums/TourMode';
import { isOnRoute } from '../engine/runStep';
import { SESSION_KEY } from '../engine/tourSession';
import type { Tour } from '../types';
import { fastTiming, testTheme } from './harness';

const CASE_LIST = '/applicants?records=case';

const queryTours: Tour[] = [
  {
    id: 'case-list',
    title: 'Case list tour',
    category: 'Screening',
    steps: [{ route: CASE_LIST, target: 'case-count', text: 'The case list', action: StepAction.None }],
  },
];

describe('TourProvider default getPathname', () => {
  beforeEach(() => {
    sessionStorage.clear();
    window.history.pushState({}, '', CASE_LIST);
  });

  afterEach(() => {
    window.history.pushState({}, '', '/');
  });

  it('with the browser already on a step route that carries a query, does not navigate again', async () => {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ tourId: 'case-list', step: 0, mode: TourMode.Auto }));
    const navigate = jest.fn();

    render(
      <TourProvider tours={queryTours} navigate={navigate} theme={testTheme} timing={fastTiming} user={null}>
        <div data-testid="case-count">3 cases</div>
      </TourProvider>,
    );

    expect(await screen.findByTestId('tour-caption')).toHaveAttribute('data-tour-id', 'case-list');
    expect(navigate).not.toHaveBeenCalled();
  });
});

describe('isOnRoute', () => {
  it.each([
    ['/help/', '/help', true],
    ['/help', '/help/', true],
    ['/', '/', true],
    ['/', '/help', false],
    ['/help/', '/', false],
    ['/helpers/', '/help', false],
    ['/help/?page=payees', '/help', true],
    ['/cases/?status=Draft', '/cases?status=Draft', true],
    ['/cases/', '/cases?status=Draft', false],
    ['/cases/?status=Draft', '/cases?status=Closed', false],
  ])('for the address %s and the route %s, says %s', (address, route, expected) => {
    const isThere = isOnRoute(address, route);

    expect(isThere).toBe(expected);
  });
});
