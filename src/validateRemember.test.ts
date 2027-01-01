import { StepAction } from './enums/StepAction';
import { validateTours } from './validateTours';
import type { Tour, TourStep } from './types';

const tourOf = (step: TourStep): Tour[] => [{ id: 'made', title: 'Made', category: 'c', steps: [step] }];
const remember = (over: Partial<TourStep> = {}): TourStep => ({ target: 'made', text: 'Keep', action: StepAction.Remember, remember: 'ref', value: 'href', ...over });

describe('validateTours on remember steps', () => {
  it('with a name, an attribute and a valid pattern, reports nothing', () => {
    const tours = tourOf(remember({ pattern: '/items/(\w+)' }));

    const result = validateTours(tours);

    expect(result.errors).toEqual([]);
  });

  it('without a variable name, reports the missing name', () => {
    const tours = tourOf(remember({ remember: 'my ref' }));

    const result = validateTours(tours);

    expect(result.errors).toEqual(['tour made step 1: remember step needs a variable name of letters, digits or _']);
  });

  it('with a broken pattern, reports the pattern', () => {
    const tours = tourOf(remember({ pattern: '(' }));

    const result = validateTours(tours);

    expect(result.errors).toEqual(['tour made step 1: pattern is not a valid regular expression']);
  });

  it('with remember on a click step, reports it belongs on a remember step', () => {
    const tours = tourOf({ target: 'made', text: 'Go', action: StepAction.Click, remember: 'ref' });

    const result = validateTours(tours);

    expect(result.errors).toEqual(['tour made step 1: remember and pattern are only for a remember step']);
  });
});
