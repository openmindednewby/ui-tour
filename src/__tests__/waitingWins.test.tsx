import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import type { ReactElement } from 'react';
import { createPortal } from 'react-dom';
import { matchesName } from '../dom/text';
import { StepAction } from '../enums/StepAction';
import { TargetRole } from '../enums/TargetRole';
import { TourMode } from '../enums/TourMode';
import type { StepTarget, Tour, TourStep } from '../types';
import { validateTours } from '../validateTours';
import { renderTour } from './harness';
import type { Harness, HarnessOptions } from './harness';

const waitingFor = (target: StepTarget): TourStep => ({ target, text: 'Your turn', action: StepAction.Click, waitForUser: true });
const clickOn = (target: StepTarget): TourStep => ({ target, text: 'The tour clicks', action: StepAction.Click });
const tourOf = (...steps: TourStep[]): Tour[] => [{ id: 't', title: 'Tour', category: 'Orders', steps }];

async function start(options: HarnessOptions): Promise<Harness> {
  const harness = renderTour({ timing: { autoMs: 60000 }, ...options });
  act(() => harness.tour().start('t', TourMode.Auto));
  await screen.findByTestId('tour-caption');
  return harness;
}

function ReviewThenPlace({ onPlace }: { onPlace: () => void }): ReactElement {
  const [reviewed, setReviewed] = useState(false);
  return <button type="button" data-testid="order-next" onClick={() => (reviewed ? onPlace() : setReviewed(true))}>{reviewed ? 'Place order' : 'Review order'}</button>;
}

describe('a button that a waiting step can mean', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  it('when the person goes Back to a click step on the same button, is not pressed by the tour', async () => {
    const onPlace = jest.fn();
    const place: StepTarget = { role: TargetRole.Button, name: 'Place order' };
    const harness = await start({ tours: tourOf(clickOn('order-next'), waitingFor(place)), page: <ReviewThenPlace onPlace={onPlace} /> });
    await screen.findByText('Place order');
    act(() => harness.tour().next());
    await screen.findByText('Waiting for you');

    act(() => harness.tour().back());

    expect(await screen.findByTestId('tour-note')).toHaveTextContent('never clicks "Place order"');
    expect(onPlace).not.toHaveBeenCalled();
  });

  it('when both steps share its test id, is not pressed even once', async () => {
    const onPlace = jest.fn();

    await start({ tours: tourOf(clickOn('order-next'), waitingFor('order-next')), page: <ReviewThenPlace onPlace={onPlace} /> });

    expect(await screen.findByTestId('tour-note')).toHaveTextContent('never clicks "Review order"');
    expect(screen.getByTestId('order-next')).toHaveTextContent('Review order');
    expect(onPlace).not.toHaveBeenCalled();
  });

  it('when a row turns into another row during a pause, is not opened', async () => {
    const opened: number[] = [];
    let turn = (): void => undefined;
    function Row(): ReactElement {
      const [order, setOrder] = useState(12);
      turn = () => setOrder(13);
      return <button type="button" data-testid="row" onClick={() => opened.push(order)}>Order {order}</button>;
    }
    await start({ tours: tourOf(clickOn('row')), page: <Row />, features: { pauseButtonEnabled: true }, timing: { cursorMs: 800, autoMs: 60000 } });
    await screen.findByTestId('tour-cursor');
    fireEvent.click(screen.getByTestId('tour-pause'));

    act(() => turn());
    fireEvent.click(screen.getByTestId('tour-pause'));

    await waitFor(() => expect(screen.getByTestId('tour-note')).toHaveTextContent('never clicks "Order 13"'), { timeout: 4000 });
    expect(opened).toEqual([]);
  });

  it('in the tour data, is reported when a clicking step shares it', () => {
    const place: StepTarget = { role: TargetRole.Button, name: 'Place order' };
    const tours = tourOf(clickOn({ ...place, nth: 1 }), waitingFor(place), { ...clickOn(place), action: StepAction.None });

    const { errors } = validateTours(tours);

    expect(errors).toEqual(['tour t step 1: acts on the target of the waiting step 2, so it is always refused']);
  });
});

describe('matchesName', () => {
  it.each(['g', 'y', 'gy'])('with the regex flag %s, answers the same every time', (flags) => {
    const want = new RegExp('Place', flags);

    const answers = [1, 2, 3].map(() => matchesName('Place order', want, undefined));

    expect(answers).toEqual([true, true, true]);
  });
});

describe('a portal drawn by a component inside a Send button', () => {
  it('when the tour clicks in the portal, still reaches the Send button through React', async () => {
    const onSend = jest.fn();
    const page = <div role="button" tabIndex={0} aria-label="Send order" onClick={onSend}>{createPortal(<button type="button" data-testid="in-portal">Details</button>, document.body)}</div>;

    await start({ tours: tourOf(clickOn('in-portal')), page });

    await waitFor(() => expect(onSend).toHaveBeenCalledTimes(1));
  });
});
