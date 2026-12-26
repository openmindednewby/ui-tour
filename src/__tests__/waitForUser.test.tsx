import { act, fireEvent, screen } from '@testing-library/react';
import { StepAction } from '../enums/StepAction';
import { TargetRole } from '../enums/TargetRole';
import { TourMode } from '../enums/TourMode';
import type { Tour, TourStep } from '../types';
import { validateTours } from '../validateTours';
import { pause, renderTour } from './harness';
import type { Harness, HarnessOptions } from './harness';

jest.mock('../dom/isPersonEvent', () => ({ isPersonEvent: () => true }));

const saveStep: TourStep = { target: { role: TargetRole.Button, name: 'Save' }, text: 'Your turn', action: StepAction.Click, waitForUser: true };
const typeStep: TourStep = { target: { role: TargetRole.Field, name: 'Payee name' }, text: 'Your turn', action: StepAction.Type, value: 'Demo', waitForUser: true };
const timing = { autoMs: 300 };

function tourWith(step: TourStep): Tour[] {
  return [{ id: 'wait', title: 'Wait tour', category: 'Payments', steps: [step, { target: 'open-payees', text: 'After you', action: StepAction.None }] }];
}

async function startWaiting(step: TourStep, options: HarnessOptions = {}, mode = TourMode.Auto): Promise<Harness> {
  const harness = renderTour({ tours: tourWith(step), timing, ...options });
  act(() => harness.tour().start('wait', mode));
  await screen.findByText('Waiting for you');
  return harness;
}

function saveButton(): HTMLElement {
  return screen.getByRole('button', { name: 'Save' });
}

describe('a step that waits for the person', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  it.each([TourMode.Auto, TourMode.Show])('in %s mode, never presses and stays on the step', async (mode) => {
    const onSave = jest.fn();

    await startWaiting(saveStep, { onSave, timing: { autoMs: 40 } }, mode);
    await act(() => pause(200));

    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByTestId('tour-text')).toHaveTextContent('Your turn');
    expect(screen.getByTestId('tour-next')).toBeDisabled();
  });

  it('when the person presses the target, goes on', async () => {
    await startWaiting(saveStep);

    fireEvent.click(saveButton());

    expect(await screen.findByText('After you')).toBeInTheDocument();
  });

  it('when the person presses something else, keeps waiting', async () => {
    await startWaiting(saveStep);

    fireEvent.click(screen.getByTestId('open-payees'));

    await act(() => pause(100));
    expect(screen.getByTestId('tour-text')).toHaveTextContent('Your turn');
  });

  it('when the target is marked disabled, keeps waiting after a press', async () => {
    await startWaiting(saveStep);
    saveButton().setAttribute('aria-disabled', 'true');

    fireEvent.click(saveButton());

    await act(() => pause(100));
    expect(screen.getByTestId('tour-text')).toHaveTextContent('Your turn');
  });

  it('when the target was drawn again while waiting, still goes on after a press', async () => {
    await startWaiting(saveStep);
    const old = saveButton();
    const fresh = old.cloneNode(true) as HTMLElement;
    old.style.display = 'none';
    old.parentElement?.append(fresh);
    old.setAttribute('aria-hidden', 'true');
    Object.defineProperty(old, 'isConnected', { value: false });

    fireEvent.click(fresh);

    expect(await screen.findByText('After you')).toBeInTheDocument();
  });

  it('when the person acts while the tour is paused, goes on only after Continue', async () => {
    await startWaiting(saveStep, { features: { pauseButtonEnabled: true } });
    fireEvent.click(screen.getByTestId('tour-pause'));

    fireEvent.click(saveButton());
    await act(() => pause(100));
    const pausedText = screen.getByTestId('tour-text').textContent;
    fireEvent.click(screen.getByTestId('tour-pause'));

    expect(pausedText).toBe('Your turn');
    expect(await screen.findByText('After you')).toBeInTheDocument();
  });

  it('on a type step, leaves the field empty and goes on when the person has typed and pressed Enter', async () => {
    await startWaiting(typeStep);
    const field = screen.getByLabelText<HTMLInputElement>('Payee name');
    const valueBefore = field.value;

    fireEvent.input(field, { target: { value: '12 4' } });
    const spaceKept = fireEvent.keyDown(field, { key: ' ' });
    await act(() => pause(50));
    const textWhileTyping = screen.getByTestId('tour-text').textContent;
    fireEvent.keyDown(field, { key: 'Enter' });

    expect(await screen.findByText('After you')).toBeInTheDocument();
    expect({ valueBefore, spaceKept, textWhileTyping }).toEqual({ valueBefore: '', spaceKept: true, textWhileTyping: 'Your turn' });
  });

  it('when the person goes Back to the step, waits for a new act', async () => {
    const harness = await startWaiting(saveStep, { timing: { autoMs: 5000 } });
    fireEvent.click(saveButton());
    await screen.findByText('After you');

    act(() => harness.tour().back());

    expect(await screen.findByText('Waiting for you')).toBeInTheDocument();
    expect(harness.tour().waitingForUser).toBe(true);
  });

  it('on a step with no action, reports a validation error', () => {
    const tours = tourWith({ ...saveStep, action: StepAction.None });

    const { errors } = validateTours(tours);

    expect(errors).toEqual(['tour wait step 1: waitForUser needs a click, type, upload or select action']);
  });

  it('with a flag that is not true or false, reports a validation error', () => {
    const tours = tourWith({ ...saveStep, waitForUser: 'yes' as unknown as boolean });

    const { errors } = validateTours(tours);

    expect(errors).toEqual(['tour wait step 1: waitForUser must be true or false']);
  });

  it('on a step with no target, reports a validation error', () => {
    const tours = tourWith({ ...saveStep, target: '' });

    const { errors } = validateTours(tours);

    expect(errors).toEqual(['tour wait step 1: missing target']);
  });
});
