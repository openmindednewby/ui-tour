import { act, screen } from '@testing-library/react';
import { StepAction } from '../enums/StepAction';
import { TourMode } from '../enums/TourMode';
import { renderTour } from './harness';
import type { Tour } from '../types';

const twoSteps: Tour = {
  id: 'two',
  title: 'Two steps',
  category: 'Payments',
  steps: [
    { target: 'open-payees', text: 'First', action: StepAction.None },
    { target: 'open-payees', text: 'Second', action: StepAction.None },
  ],
};

describe('TourCaption forward button', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  it('on a step before the last, reads Next', async () => {
    const harness = renderTour({ tours: [twoSteps] });

    act(() => harness.tour().start('two', TourMode.Guide));

    expect(await screen.findByTestId('tour-next')).toHaveTextContent('Next');
  });

  it('on the last step, reads Done', async () => {
    const harness = renderTour({ tours: [twoSteps] });
    act(() => harness.tour().start('two', TourMode.Guide));
    await screen.findByText('First');

    act(() => harness.tour().next());

    expect(await screen.findByText('Second')).toBeInTheDocument();
    expect(screen.getByTestId('tour-next')).toHaveTextContent('Done');
  });
});
