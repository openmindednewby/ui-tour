import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { StepAction } from '../enums/StepAction';
import { TargetRole } from '../enums/TargetRole';
import { TourMode } from '../enums/TourMode';
import type { Tour, TourStep } from '../types';
import { renderTour } from './harness';
import type { Harness, HarnessOptions } from './harness';

const checkStep: TourStep = { target: 'open-payees', text: 'Check it', action: StepAction.Click };
const saveStep: TourStep = { target: { role: TargetRole.Button, name: 'Save' }, text: 'Save it', action: StepAction.Click };
const typeStep: TourStep = { target: { role: TargetRole.Field, name: 'Payee name' }, text: 'Type it', action: StepAction.Type, value: 'Demo' };

function tourWith(step: TourStep): Tour[] {
  return [{ id: 'check', title: 'Check tour', category: 'Orders', allowSave: true, steps: [step] }];
}

async function pauseBeforeAction(options: HarnessOptions): Promise<Harness> {
  const harness = renderTour(options);
  act(() => harness.tour().start('check', TourMode.Auto));
  fireEvent.click(screen.getByTestId('tour-pause'));
  await screen.findByTestId('tour-cursor');
  return harness;
}

function goOn(): void {
  fireEvent.click(screen.getByTestId('tour-pause'));
}

function optionsFor(step: TourStep, over: HarnessOptions = {}): HarnessOptions {
  return { tours: tourWith(step), features: { pauseButtonEnabled: true }, timing: { cursorMs: 60, autoMs: 60000 }, ...over };
}

describe('a tour that goes on after a pause before the action', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  it('when the button now says Send, refuses the press', async () => {
    const onPayees = jest.fn();
    await pauseBeforeAction(optionsFor(checkStep, { onPayees }));
    screen.getByTestId('open-payees').setAttribute('aria-label', 'Send');

    goOn();

    expect(await screen.findByTestId('tour-note')).toHaveTextContent('never clicks "Send"');
    expect(onPayees).not.toHaveBeenCalled();
  });

  it('when the app no longer allows writes, refuses the press', async () => {
    const onSave = jest.fn();
    const options = optionsFor(saveStep, { onSave, allowWrites: true });
    const harness = await pauseBeforeAction(options);
    options.allowWrites = false;
    harness.rerender();

    goOn();

    expect(await screen.findByTestId('tour-note')).toHaveTextContent('never clicks "Save"');
    expect(onSave).not.toHaveBeenCalled();
  });

  it('when the step now waits for the person, does not press', async () => {
    const onPayees = jest.fn();
    const options = optionsFor(checkStep, { onPayees });
    const harness = await pauseBeforeAction(options);
    options.tours = tourWith({ ...checkStep, waitForUser: true });
    harness.rerender();

    goOn();

    expect(await screen.findByTestId('tour-note')).toHaveTextContent('never clicks "Payees"');
    expect(onPayees).not.toHaveBeenCalled();
  });

  it('when the type step now waits for the person, does not type', async () => {
    const options = optionsFor(typeStep);
    const harness = await pauseBeforeAction(options);
    options.tours = tourWith({ ...typeStep, waitForUser: true });
    harness.rerender();

    goOn();

    expect(await screen.findByTestId('tour-note')).toHaveTextContent('never clicks "Payee name"');
    expect(screen.getByLabelText('Payee name')).toHaveValue('');
  });

  it('when nothing changed, presses once', async () => {
    const onPayees = jest.fn();
    await pauseBeforeAction(optionsFor(checkStep, { onPayees }));

    goOn();

    await waitFor(() => expect(onPayees).toHaveBeenCalledTimes(1));
  });
});
