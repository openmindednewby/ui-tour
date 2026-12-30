import { StepAction } from './enums/StepAction';
import type { TourStep } from './types';
import { validateTours } from './validateTours';

function errorsFor(step: TourStep): string[] {
  return validateTours([{ id: 't', title: 'T', category: 'C', steps: [step] }]).errors;
}

describe('validateTours on pickText and toggle steps', () => {
  it('with a pickText step without text, reports the step', () => {
    const step: TourStep = { target: 'views', text: 'Views', action: StepAction.PickText };

    const errors = errorsFor(step);

    expect(errors).toEqual(['tour t step 1: pickText step needs the item text']);
  });

  it('with a toggle value other than on or off, reports the step', () => {
    const step: TourStep = { target: 'alerts', text: 'Alerts', action: StepAction.Toggle, value: 'yes' };

    const errors = errorsFor(step);

    expect(errors).toEqual(['tour t step 1: toggle step needs value "on" or "off"']);
  });

  it('with ignoreCase on a click step, reports the step', () => {
    const step: TourStep = { target: 'go', text: 'Go', action: StepAction.Click, ignoreCase: true };

    const errors = errorsFor(step);

    expect(errors).toEqual(['tour t step 1: ignoreCase is only for a pickText step']);
  });

  it('with a valid pickText and toggle step, reports nothing', () => {
    const steps: TourStep[] = [
      { target: 'views', text: 'Views', action: StepAction.PickText, value: 'Closed', ignoreCase: true },
      { target: 'alerts', text: 'Alerts', action: StepAction.Toggle, value: 'off' },
    ];

    const result = validateTours([{ id: 't', title: 'T', category: 'C', steps }]);

    expect(result.errors).toEqual([]);
  });
});
