import { StepAction } from './enums/StepAction';
import { validateTours } from './validateTours';

describe('validateTours on a select step', () => {
  it('without a value, reports the step', () => {
    const tours = [{ id: 't', title: 'T', category: 'C', steps: [{ target: 'role', text: 'Role', action: StepAction.Select }] }];

    const errors = validateTours(tours);

    expect(errors.errors.some((error: string) => error.includes('select step needs an option value'))).toBe(true);
  });
});
