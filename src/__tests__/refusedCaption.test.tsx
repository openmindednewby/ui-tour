import { act, screen } from '@testing-library/react';
import { StepAction } from '../enums/StepAction';
import { TourMode } from '../enums/TourMode';
import type { Tour, TourStep } from '../types';
import { renderTour } from './harness';

const send: TourStep = { target: 'send', text: 'Send it', action: StepAction.Click };
const look: TourStep = { target: 'send', text: 'Look', action: StepAction.None };
const toursOf = (...steps: TourStep[]): Tour[] => [{ id: 't', title: 'Tour', category: 'Orders', steps }];
const page = <button type="button" data-testid="send">Send order</button>;

describe('the caption after a refusal', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  it.each([
    { why: 'in Auto, where the tour has stopped', mode: TourMode.Auto, tours: toursOf(send, look), times: 0 },
    { why: 'on the last step, where the button says Done', mode: TourMode.Show, tours: toursOf(send), times: 0 },
    { why: 'on a step before the last in Show me', mode: TourMode.Show, tours: toursOf(send, look), times: 1 },
  ])('$why, says "Press Next to continue" $times times', async ({ mode, tours, times }) => {
    const harness = renderTour({ tours, page });

    act(() => harness.tour().start('t', mode));

    expect(await screen.findByTestId('tour-note')).toHaveTextContent('The tour never clicks "Send order".');
    expect(screen.getByTestId('tour-caption').textContent?.split('Press Next to continue')).toHaveLength(times + 1);
  });
});
