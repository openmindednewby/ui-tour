import { StepAction } from './enums/StepAction';
import type { Tour, TourStep } from './types';
import { validateTours } from './validateTours';

const save: TourStep = { target: 'save', text: 'Save', action: StepAction.Click, creates: true };
const remove: TourStep = { target: 'delete', text: 'Delete', action: StepAction.Click, cleanup: true };
const tourOf = (steps: TourStep[], allowSave = true): Tour => ({ id: 't', title: 'T', category: 'C', allowSave, steps });

describe('validateTours', () => {
  it('with a creates press followed by a cleanup press, returns no errors', () => {
    const tour = tourOf([save, remove]);

    const result = validateTours([tour]);

    expect(result.errors).toEqual([]);
  });

  it('with a creates press and no cleanup step after it, reports the missing cleanup', () => {
    const tour = tourOf([save]);

    const result = validateTours([tour]);

    expect(result.errors).toEqual(['tour t step 1: creates needs a later cleanup step']);
  });

  it('with a cleanup step and no creates press before it, reports the unpaired cleanup', () => {
    const tour = tourOf([remove, save, remove]);

    const result = validateTours([tour]);

    expect(result.errors).toEqual(['tour t step 1: cleanup needs an earlier creates step']);
  });

  it('with an optional cleanup step, reports that cleanup is required', () => {
    const tour = tourOf([save, { ...remove, optional: true }]);

    const result = validateTours([tour]);

    expect(result.errors).toEqual(['tour t step 2: cleanup step cannot be optional']);
  });

  it('with a cleanup step that is not a click, reports it', () => {
    const tour = tourOf([save, { ...remove, action: StepAction.None }]);

    const result = validateTours([tour]);

    expect(result.errors).toEqual(['tour t step 2: cleanup step must be a click']);
  });

  it('with a creates press in a tour without allowSave, reports it', () => {
    const tour = tourOf([save, remove], false);

    const result = validateTours([tour]);

    expect(result.errors).toEqual(['tour t: creates and cleanup steps need allowSave: true']);
  });
});
