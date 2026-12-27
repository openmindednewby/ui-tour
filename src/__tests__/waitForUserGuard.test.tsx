import { act, fireEvent, screen } from '@testing-library/react';
import { StepAction } from '../enums/StepAction';
import { TargetRole } from '../enums/TargetRole';
import { TourMode } from '../enums/TourMode';
import type { Tour } from '../types';
import { pause, renderTour } from './harness';
import type { Harness } from './harness';

const ALL_MODES = [TourMode.Guide, TourMode.Show, TourMode.Auto];
const features = { pauseButtonEnabled: true, markBeforePressEnabled: true };
const everyWriteAllowed = { allowWrites: true, testTenant: true, features };

const tours: Tour[] = [{
  id: 'order',
  title: 'Order tour',
  category: 'Orders',
  allowSave: true,
  recipe: true,
  allowWrites: true,
  steps: [
    { target: 'open-payees', text: 'Before', action: StepAction.None },
    { target: { role: TargetRole.Button, name: 'Save' }, text: 'Your turn', action: StepAction.Click, waitForUser: true },
    { target: 'open-payees', text: 'After you', action: StepAction.None },
  ],
}];

async function startAtUserStep(onSave: jest.Mock, mode: TourMode): Promise<Harness> {
  const harness = renderTour({ ...everyWriteAllowed, tours, onSave });
  act(() => harness.tour().start('order', mode));
  act(() => harness.tour().next());
  await screen.findByText('Waiting for you');
  return harness;
}

describe('a waiting step with every write allowed', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  it.each(ALL_MODES)('in %s mode, is never pressed by the tour, also after a pause, a new render, Back and a reload', async (mode) => {
    const onSave = jest.fn();
    const harness = await startAtUserStep(onSave, mode);

    act(() => harness.tour().togglePause());
    await act(() => pause(120));
    act(() => harness.tour().togglePause());
    harness.rerender();
    await act(() => pause(120));
    act(() => harness.tour().back());
    act(() => harness.tour().next());
    await act(() => pause(120));
    harness.unmount();
    const reloaded = renderTour({ ...everyWriteAllowed, tours, onSave });
    await screen.findByText('Waiting for you');
    await act(() => pause(120));

    expect(onSave).not.toHaveBeenCalled();
    expect(reloaded.tour().active?.step).toBe(1);
    expect(reloaded.tour().waitingForUser).toBe(true);
  });

  it.each(ALL_MODES)('in %s mode when a script presses the target, keeps waiting', async (mode) => {
    const harness = await startAtUserStep(jest.fn(), mode);

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await act(() => pause(150));
    expect(harness.tour().active?.step).toBe(1);
    expect(harness.tour().waitingForUser).toBe(true);
  });

  it('when ArrowRight is pressed, neither moves on nor performs the action', async () => {
    const onSave = jest.fn();
    const harness = await startAtUserStep(onSave, TourMode.Auto);

    fireEvent.keyDown(window, { key: 'ArrowRight' });

    await act(() => pause(120));
    expect(harness.tour().active?.step).toBe(1);
    expect(onSave).not.toHaveBeenCalled();
  });
});
