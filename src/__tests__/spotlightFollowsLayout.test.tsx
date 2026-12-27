import { render, renderHook, screen, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { useTargetRect } from '../help/useTargetRect';

function Probe(): ReactElement {
  const rect = useTargetRect('goal');
  return <p data-testid="top">{rect === null ? 'none' : rect.y}</p>;
}

function placeGoal(top: number): void {
  const box = { x: 40, y: top, left: 40, top, width: 100, height: 44, right: 140, bottom: top + 44, toJSON: () => ({}) };
  screen.getByTestId('goal').getBoundingClientRect = () => box as DOMRect;
}

describe('useTargetRect', () => {
  it('when a late web font moves the target without a scroll or resize, gives the new place', async () => {
    render(<><button type="button" data-testid="goal">Orders</button><Probe /></>);

    placeGoal(110);

    await waitFor(() => expect(screen.getByTestId('top')).toHaveTextContent('110'));
  });

  it.each([
    { what: 'no target', testId: undefined, timers: 0 },
    { what: 'a target', testId: 'goal', timers: 1 },
  ])('with $what, starts $timers timers and leaves none behind', ({ testId, timers }) => {
    const started = jest.spyOn(globalThis, 'setInterval');
    const stopped = jest.spyOn(globalThis, 'clearInterval');

    renderHook(() => useTargetRect(testId)).unmount();

    const counts = { started: started.mock.calls.length, stopped: stopped.mock.calls.length };
    started.mockRestore();
    stopped.mockRestore();
    expect(counts).toEqual({ started: timers, stopped: timers });
  });
});
