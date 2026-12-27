import { act, screen, waitFor } from '@testing-library/react';
import { StepAction } from '../enums/StepAction';
import { TourMode } from '../enums/TourMode';
import { pause, renderTour } from './harness';

const tours = [{ id: 't', title: 'Tour', category: 'Orders', steps: [{ target: 'open-payees', text: 'Look here', action: StepAction.None }] }];

function placeTarget(top: number): void {
  const box = { x: 40, y: top, left: 40, top, width: 100, height: 44, right: 140, bottom: top + 44, toJSON: () => ({}) };
  screen.getByTestId('open-payees').getBoundingClientRect = () => box as DOMRect;
}

const ringTop = (): number => Number.parseFloat(screen.getByTestId('tour-ring').style.top);

describe('the mark on the target', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  it('when a late web font moves the target without a scroll or resize, moves with it', async () => {
    const harness = renderTour({ tours });
    placeTarget(100);
    act(() => harness.tour().start('t', TourMode.Show));
    await screen.findByTestId('tour-ring');
    const before = ringTop();

    placeTarget(110);

    await waitFor(() => expect(ringTop()).toBe(before + 10));
  });

  it('when the target leaves the page, stays where it was', async () => {
    const harness = renderTour({ tours });
    placeTarget(100);
    act(() => harness.tour().start('t', TourMode.Show));
    await screen.findByTestId('tour-ring');
    const before = ringTop();
    const target = screen.getByTestId('open-payees');
    placeTarget(0);
    target.remove();

    await act(() => pause(300));

    expect(ringTop()).toBe(before);
  });
});
