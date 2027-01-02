import { act, screen, waitFor } from '@testing-library/react';
import { StepAction } from '../enums/StepAction';
import { TargetRole } from '../enums/TargetRole';
import { TourFailReason } from '../enums/TourFailReason';
import { TourMode } from '../enums/TourMode';
import { TourRunState } from '../enums/TourRunState';
import type { Tour } from '../types';
import { pause, renderTour, testTours } from './harness';

const RUN_STATE = 'data-tour-run-state';
const WHOLE_RUN = { timeout: 5000 };

const optionalSaveTours: Tour[] = [
  ...testTours,
  {
    id: 'optional-save',
    title: 'Optional save tour',
    category: 'Payments',
    steps: [
      { target: { role: TargetRole.Button, name: 'Save' }, text: 'Maybe save', action: StepAction.Click, optional: true },
      { target: 'open-payees', text: 'After optional save', action: StepAction.None },
    ],
  },
];

function runState(): string | null {
  return screen.getByTestId('tour-run-state').getAttribute(RUN_STATE);
}

describe('TourProvider run state', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  it('in auto mode with a required missing target, stops on that step and marks the run failed', async () => {
    const onRunResult = jest.fn();
    const harness = renderTour({ onRunResult });

    act(() => harness.tour().start('missing', TourMode.Auto));

    await waitFor(() => expect(runState()).toBe('failed:3'), WHOLE_RUN);
    await act(() => pause(200));
    expect(screen.getByTestId('tour-text')).toHaveTextContent('Required gone');
    expect(screen.getByTestId('tour-run-state')).toHaveAttribute('data-tour-run-reason', TourFailReason.Missing);
    expect(onRunResult).toHaveBeenCalledTimes(1);
    expect(onRunResult).toHaveBeenCalledWith({ state: TourRunState.Failed, tourId: 'missing', mode: TourMode.Auto, step: 3, reason: TourFailReason.Missing });
  });

  it('in auto mode on a required Save button, stops without clicking and marks the run failed as refused', async () => {
    const onSave = jest.fn();
    const harness = renderTour({ onSave });

    act(() => harness.tour().start('danger', TourMode.Auto));

    await waitFor(() => expect(runState()).toBe('failed:1'), WHOLE_RUN);
    await act(() => pause(200));
    expect(screen.getByTestId('tour-text')).toHaveTextContent('Save it');
    expect(screen.getByTestId('tour-run-state')).toHaveAttribute('data-tour-run-reason', TourFailReason.Refused);
    expect(onSave).not.toHaveBeenCalled();
  });

  it('in auto mode on an optional Save button, skips it and marks the run passed', async () => {
    const onSave = jest.fn();
    const onRunResult = jest.fn();
    const harness = renderTour({ onSave, onRunResult, tours: optionalSaveTours });

    act(() => harness.tour().start('optional-save', TourMode.Auto));

    await waitFor(() => expect(runState()).toBe(TourRunState.Passed), WHOLE_RUN);
    expect(onSave).not.toHaveBeenCalled();
    expect(onRunResult).toHaveBeenCalledWith({ state: TourRunState.Passed, tourId: 'optional-save', mode: TourMode.Auto, step: 0, reason: null });
  });

  it('in auto mode when every step plays to the end, marks the run passed', async () => {
    const harness = renderTour();

    act(() => harness.tour().start('payees', TourMode.Auto));

    await waitFor(() => expect(runState()).toBe(TourRunState.Passed), WHOLE_RUN);
    expect(screen.getByTestId('tour-run-state')).toHaveAttribute('data-tour-run-tour', 'payees');
  });

  it('while a tour plays, marks the run running', () => {
    const harness = renderTour();

    act(() => harness.tour().start('payees', TourMode.Guide));

    expect(runState()).toBe(TourRunState.Running);
  });

  it('when the tour is ended early, marks the run quit', () => {
    const harness = renderTour();
    act(() => harness.tour().start('payees', TourMode.Guide));

    act(() => harness.tour().end());

    expect(runState()).toBe(TourRunState.Quit);
  });

  it('in guide mode with a required missing target, keeps the run running', async () => {
    const harness = renderTour();
    act(() => harness.tour().start('missing', TourMode.Guide));

    act(() => harness.tour().next());

    await screen.findByTestId('tour-note');
    expect(runState()).toBe(TourRunState.Running);
  });
});
