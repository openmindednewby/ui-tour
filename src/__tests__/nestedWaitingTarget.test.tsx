import { act, screen, waitFor } from '@testing-library/react';
import { StepAction } from '../enums/StepAction';
import { TargetRole } from '../enums/TargetRole';
import { TourMode } from '../enums/TourMode';
import type { StepTarget, Tour } from '../types';
import { renderTour } from './harness';

function toursWaitingFor(target: StepTarget): Tour[] {
  return [{
    id: 'order',
    title: 'Order tour',
    category: 'Orders',
    steps: [
      { target: 'order-card', text: 'Open the card', action: StepAction.Click },
      { target, text: 'Your turn', action: StepAction.Click, waitForUser: true },
    ],
  }];
}

describe('a click step on a card that holds the button of a later waiting step', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  afterEach(() => {
    Reflect.deleteProperty(document, 'elementFromPoint');
  });

  it.each<{ kind: string; target: StepTarget }>([
    { kind: 'test id', target: 'place' },
    { kind: 'role and name', target: { role: TargetRole.Button, name: 'Place order' } },
  ])('with that button named by $kind under the cursor, refuses the press', async ({ target }) => {
    const onPlace = jest.fn();
    const page = <div data-testid="order-card" aria-label="Order card"><button type="button" data-testid="place" onClick={onPlace}>Place order</button></div>;
    const harness = renderTour({ tours: toursWaitingFor(target), page });
    document.elementFromPoint = () => screen.getByTestId('place');

    act(() => harness.tour().start('order', TourMode.Auto));

    await waitFor(() => expect(screen.getByTestId('tour-note')).toHaveTextContent('never clicks "Place order"'));
    expect(onPlace).not.toHaveBeenCalled();
  });
});
