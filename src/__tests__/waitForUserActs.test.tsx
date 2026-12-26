import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { Pressable, Text } from 'react-native';
import { StepAction } from '../enums/StepAction';
import { TourMode } from '../enums/TourMode';
import { TourRunState } from '../enums/TourRunState';
import type { Tour, TourStep } from '../types';
import { pause, renderTour } from './harness';
import type { Harness, HarnessOptions } from './harness';

jest.mock('../dom/isPersonEvent', () => ({ isPersonEvent: () => true }));

const lastStep: TourStep = { target: 'other', text: 'After you', action: StepAction.None };
const pressStep: TourStep = { target: 'press', text: 'Your turn', action: StepAction.Click, waitForUser: true };
const fieldStep: TourStep = { target: 'field', text: 'Your turn', action: StepAction.Type, waitForUser: true };
const fileStep: TourStep = { target: 'file', text: 'Your turn', action: StepAction.Upload, waitForUser: true };
const listStep: TourStep = { target: 'list', text: 'Your turn', action: StepAction.Select, waitForUser: true };

const noop = (): void => undefined;

function plainPressable(onPress: () => void): ReactElement {
  return <main><Pressable testID="press" onPress={onPress}><Text>Place order</Text></Pressable><button type="button" data-testid="other">Other</button></main>;
}

function pageWith(): ReactElement {
  return (
    <main>
      <Pressable testID="press" role="button"><Text>Place order</Text></Pressable>
      <input data-testid="field" />
      <input type="file" data-testid="file" />
      <input data-testid="note" />
      <input type="file" data-testid="logo" />
      <select data-testid="list"><option>One</option><option>Two</option></select>
      <button type="button" data-testid="other">Other</button>
    </main>
  );
}

function tourOf(...steps: TourStep[]): Tour[] {
  return [{ id: 'wait', title: 'Wait tour', category: 'Orders', steps }];
}

function startTour(steps: TourStep[], options: HarnessOptions = {}): Harness {
  const harness = renderTour({ tours: tourOf(...steps), page: pageWith(), timing: { autoMs: 5000 }, ...options });
  act(() => harness.tour().start('wait', TourMode.Auto));
  return harness;
}

async function startWaiting(steps: TourStep[], options: HarnessOptions = {}): Promise<Harness> {
  const harness = startTour(steps, options);
  await screen.findByText('Waiting for you');
  return harness;
}

describe('a waiting step and the acts around it', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  it('after Next during typing, gets no more letters from the step before', async () => {
    const harness = startTour([{ target: 'note', text: 'Typing', action: StepAction.Type, value: 'abcdefghij' }, fieldStep], { timing: { typeMs: 30 } });
    await waitFor(() => expect(screen.getByTestId<HTMLInputElement>('note').value.length).toBeGreaterThan(1));
    act(() => harness.tour().next());
    const typedSoFar = screen.getByTestId<HTMLInputElement>('note').value;

    await act(() => pause(300));

    expect(screen.getByTestId('note')).toHaveValue(typedSoFar);
  });

  it('when a slow file of the step before arrives, does not take it', async () => {
    let arrive = noop;
    globalThis.fetch = jest.fn(() => new Promise<Response>((resolve) => {
      arrive = () => resolve({ ok: true, blob: () => Promise.resolve(new Blob(['x'])) } as Response);
    }));
    const harness = startTour([{ ...fileStep, target: 'logo', waitForUser: undefined, value: 'https://files.example.test/a.png' }, fileStep]);
    const onChange = jest.fn();
    screen.getByTestId('logo').addEventListener('change', onChange);
    await waitFor(() => expect(globalThis.fetch).toHaveBeenCalled());
    act(() => harness.tour().next());
    await screen.findByText('Waiting for you');

    arrive();
    await act(() => pause(100));

    expect(onChange).not.toHaveBeenCalled();
    expect(harness.tour().waitingForUser).toBe(true);
  });

  it('with Space on the target, leaves the key to the target', async () => {
    const harness = await startWaiting([pressStep, lastStep]);

    act(() => void fireEvent.keyDown(screen.getByTestId('press'), { key: ' ' }));

    expect(harness.tour().paused).toBe(false);
  });

  it('when a Pressable that is no real button is pressed with Enter, goes on after its one press', async () => {
    const onPress = jest.fn();
    await startWaiting([pressStep, lastStep], { page: plainPressable(onPress) });

    fireEvent.keyDown(screen.getByTestId('press'), { key: 'Enter' });
    fireEvent.keyUp(screen.getByTestId('press'), { key: 'Enter' });

    expect(await screen.findByText('After you')).toBeInTheDocument();
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('when Space does not press a Pressable that is no real button, keeps waiting', async () => {
    const onPress = jest.fn();
    const harness = await startWaiting([pressStep, lastStep], { page: plainPressable(onPress) });

    fireEvent.keyDown(screen.getByTestId('press'), { key: ' ' });
    fireEvent.keyUp(screen.getByTestId('press'), { key: ' ' });

    await act(() => pause(100));
    expect(onPress).not.toHaveBeenCalled();
    expect(harness.tour().waitingForUser).toBe(true);
  });

  it('when a key pressed on the step before is released on the target, keeps waiting', async () => {
    const harness = startTour([{ ...lastStep, text: 'Before' }, pressStep, lastStep], { page: plainPressable(noop) });
    fireEvent.keyDown(screen.getByTestId('other'), { key: 'Enter' });
    act(() => harness.tour().next());
    await screen.findByText('Waiting for you');

    fireEvent.keyUp(screen.getByTestId('press'), { key: 'Enter' });

    await act(() => pause(100));
    expect(harness.tour().waitingForUser).toBe(true);
  });

  it('when the app passes new vars and steps after the person typed, still goes on with Enter', async () => {
    const options: HarnessOptions = { vars: { name: 'a' } };
    const harness = renderTour(Object.assign(options, { tours: tourOf(fieldStep, lastStep), page: pageWith(), timing: { autoMs: 5000 } }));
    act(() => harness.tour().start('wait', TourMode.Auto));
    await screen.findByText('Waiting for you');
    fireEvent.input(screen.getByTestId('field'), { target: { value: '12' } });
    Object.assign(options, { vars: { name: 'a' }, tours: tourOf({ ...fieldStep }, lastStep) });
    harness.rerender();

    fireEvent.keyDown(screen.getByTestId('field'), { key: 'Enter' });

    expect(await screen.findByText('After you')).toBeInTheDocument();
  });

  it('when the person leaves the field after typing, goes on', async () => {
    await startWaiting([fieldStep, lastStep]);
    fireEvent.input(screen.getByTestId('field'), { target: { value: '12' } });

    fireEvent.focusOut(screen.getByTestId('field'));

    expect(await screen.findByText('After you')).toBeInTheDocument();
  });

  it('with text that was there before the step, waits for the person to type', async () => {
    const harness = startTour([{ ...lastStep, text: 'Before' }, fieldStep, lastStep]);
    fireEvent.input(screen.getByTestId('field'), { target: { value: 'ab' } });
    act(() => harness.tour().next());
    await screen.findByText('Waiting for you');

    fireEvent.keyDown(screen.getByTestId('field'), { key: 'Enter' });

    await act(() => pause(100));
    expect(harness.tour().waitingForUser).toBe(true);
  });

  it.each([{ name: 'list', step: listStep }, { name: 'file', step: fileStep }])('when the person changes the $name, goes on', async ({ name, step }) => {
    await startWaiting([step, lastStep]);

    fireEvent.change(screen.getByTestId(name));

    expect(await screen.findByText('After you')).toBeInTheDocument();
  });

  it('as the last step, ends the tour as passed after the act', async () => {
    const harness = await startWaiting([pressStep]);

    fireEvent.click(screen.getByTestId('press'));

    await waitFor(() => expect(harness.tour().run.state).toBe(TourRunState.Passed));
    expect(harness.tour().active).toBeNull();
  });
});
