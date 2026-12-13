import { render, screen } from '@testing-library/react';
import { TourProvider } from '../components/TourProvider';
import { StepAction } from '../enums/StepAction';
import { TourMode } from '../enums/TourMode';
import * as stepModule from '../engine/runStep';
import { SESSION_KEY } from '../engine/tourSession';
import type { Tour } from '../types';
import { fastTiming, testTheme } from './harness';

const STALL_WAIT_MS = 3000;

const oneStepTour: Tour[] = [
  { id: 'land', title: 'Land tour', category: 'Screening', steps: [{ target: 'landed', text: 'Landed', action: StepAction.None }] },
];

describe('useStepRunner', () => {
  beforeEach(() => {
    sessionStorage.clear();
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
    await new Promise((resolve) => setTimeout(resolve, STALL_WAIT_MS));
    expect(spy.mock.calls.length).toBeGreaterThan(1);
    expect(marker).toHaveAttribute('data-tour-run-state', 'passed');
  }, 10000);
});
