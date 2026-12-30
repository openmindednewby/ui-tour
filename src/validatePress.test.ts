import { StepAction } from './enums/StepAction';
import type { TourStep } from './types';
import { validateTours } from './validateTours';

function errorsFor(step: TourStep): string[] {
  return validateTours([{ id: 't', title: 'T', category: 'C', steps: [step] }]).errors;
}

describe('validateTours on press steps', () => {
  it('with a press value that is not Escape, Enter or Tab, reports the step', () => {
    const step: TourStep = { target: 'menu', text: 'Close', action: StepAction.Press, value: 'Esc' };

    const errors = errorsFor(step);

    expect(errors).toEqual(['tour t step 1: press step needs value "Escape", "Enter" or "Tab"']);
  });

  it('with a press step on Escape, reports nothing', () => {
    const step: TourStep = { target: 'menu', text: 'Close', action: StepAction.Press, value: 'Escape' };

    const errors = errorsFor(step);

    expect(errors).toEqual([]);
  });
});
