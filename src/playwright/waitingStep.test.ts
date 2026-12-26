import { expectAllToursPlay } from './playAllTours';
import type { TourLocator, TourPage } from './types';

interface FakeTour {
  page: TourPage;
  act: () => void;
}

const COUNT_BY_PART: ReadonlyArray<[string, number]> = [['tour-start-', 1], ['tour-group-', 0], ['tour-picker', 1], ['tour-skip', 0]];

function waitingTour(): FakeTour {
  let acted = false;
  const attributes = (): Record<string, string> => ({ 'data-testid': 'tour-start-order-auto', 'data-tour-step': '1', 'data-tour-steps': '1', 'data-tour-skipped': '0', 'data-tour-waiting': 'true' });
  const locator = (selector: string): TourLocator => ({
    count: async () => COUNT_BY_PART.find(([part]) => selector.includes(part))?.[1] ?? (acted ? 0 : 1),
    click: async () => undefined,
    getAttribute: async (name: string) => attributes()[name] ?? null,
    nth: () => locator(selector),
    first: () => locator(selector),
  });
  return {
    page: { locator, keyboard: { press: async () => undefined }, waitForTimeout: async () => undefined },
    act: () => {
      acted = true;
    },
  };
}

describe('expectAllToursPlay on a step that waits for the person', () => {
  it('without onWaiting, reports the step as waiting and not as stuck', async () => {
    const { page } = waitingTour();
    const options = { pollMs: 1, stepTimeoutMs: 5 };

    const run = expectAllToursPlay(page, options);

    await expect(run).rejects.toThrow('tour order step 1/1: waiting for the person');
  });

  it('with onWaiting, acts once for the person and passes the tour', async () => {
    const { page, act } = waitingTour();
    const onWaiting = jest.fn(async () => act());
    const options = { pollMs: 1, stepTimeoutMs: 5, onWaiting };

    await expectAllToursPlay(page, options);

    expect(onWaiting.mock.calls).toEqual([[page, { tourId: 'order', step: 1 }]]);
  });
});
