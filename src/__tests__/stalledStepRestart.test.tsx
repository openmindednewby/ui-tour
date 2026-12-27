import { act, render, screen, waitFor } from '@testing-library/react';
import { TourProvider } from '../components/TourProvider';
import { StepAction } from '../enums/StepAction';
import { TourMode } from '../enums/TourMode';
import * as stepModule from '../engine/runStep';
import { SESSION_KEY } from '../engine/tourSession';
import type { Tour } from '../types';
import { fastTiming, testTheme } from './harness';

const RESTART_LIMIT_MS = 8000;

const oneStepTour: Tour[] = [
  { id: 'land', title: 'Land tour', category: 'Screening', steps: [{ target: 'landed', text: 'Landed', action: StepAction.None }] },
];

describe('useStepRunner', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('with a step run that never settles, restarts the step and finishes the tour', async () => {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ tourId: 'land', step: 0, mode: TourMode.Auto }));
    const realRunStep = stepModule.runStep;
    const spy = jest.spyOn(stepModule, 'runStep').mockImplementationOnce(() => new Promise(() => undefined)).mockImplementation(realRunStep);

    render(
      <TourProvider tours={oneStepTour} navigate={jest.fn()} getPathname={() => '/'} theme={testTheme} timing={fastTiming} user={null}>
        <div data-testid="landed">Landed</div>
      </TourProvider>,
    );

    const marker = await screen.findByTestId('tour-run-state');
    await waitFor(() => expect(marker).toHaveAttribute('data-tour-run-state', 'passed'), { timeout: RESTART_LIMIT_MS });
    expect(spy.mock.calls.length).toBeGreaterThan(1);
  }, 10000);

  it.each([
    { why: 'without new flags', features: undefined, runsAfterTwoWaits: 2 },
    { why: 'with a new flag', features: { pauseButtonEnabled: true }, runsAfterTwoWaits: 1 },
  ])('with a hung step in a tour $why, has run it $runsAfterTwoWaits times after two waits and again after five', ({ features, runsAfterTwoWaits }) => {
    jest.useFakeTimers();
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ tourId: 'land', step: 0, mode: TourMode.Show }));
    const spy = jest.spyOn(stepModule, 'runStep').mockReset().mockImplementation(() => new Promise(() => undefined));
    const timing = { ...fastTiming, cursorMs: 0, waitMs: 400 };
    render(<TourProvider tours={oneStepTour} navigate={jest.fn()} getPathname={() => '/'} theme={testTheme} timing={timing} user={null} features={features}><div data-testid="landed">Landed</div></TourProvider>);

    act(() => void jest.advanceTimersByTime(2400));
    const afterTwoWaits = spy.mock.calls.length;
    act(() => void jest.advanceTimersByTime(1000));

    expect(afterTwoWaits).toBe(runsAfterTwoWaits);
    expect(spy.mock.calls.length).toBeGreaterThan(1);
  }, 10000);
});
