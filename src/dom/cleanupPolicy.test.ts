import { StepAction } from '../enums/StepAction';
import { WritePolicy } from '../enums/WritePolicy';
import type { Tour } from '../types';
import { isForbiddenWrite, writePolicyOf } from './forbidden';

const pairedTour: Tour = {
  id: 'saved-search',
  title: 'Saved search',
  category: 'Review',
  allowSave: true,
  steps: [
    { target: 'save', text: 'Save', action: StepAction.Click, creates: true },
    { target: 'delete', text: 'Delete', action: StepAction.Click, cleanup: true },
  ],
};

describe('isForbiddenWrite', () => {
  it('with a cleanup Delete press on a test tenant, allows it', () => {
    const forbidden = isForbiddenWrite('Delete', WritePolicy.TestTenantActions, true);

    expect(forbidden).toBe(false);
  });

  it('with a cleanup Remove press on a test tenant, allows it', () => {
    const forbidden = isForbiddenWrite('Remove', WritePolicy.TestTenantActions, true);

    expect(forbidden).toBe(false);
  });

  it('with a Delete press that is not a cleanup step on a test tenant, refuses it', () => {
    const forbidden = isForbiddenWrite('Delete', WritePolicy.TestTenantActions, false);

    expect(forbidden).toBe(true);
  });

  it('with a cleanup Delete press under PlainSave, refuses it', () => {
    const forbidden = isForbiddenWrite('Delete', WritePolicy.PlainSave, true);

    expect(forbidden).toBe(true);
  });

  it('with a cleanup step pressing Pay on a test tenant, refuses it', () => {
    const forbidden = isForbiddenWrite('Pay now', WritePolicy.TestTenantActions, true);

    expect(forbidden).toBe(true);
  });
});

describe('writePolicyOf', () => {
  it('with a tour whose save is paired with a cleanup step on a tenant that is not a test tenant, returns None', () => {
    const policy = writePolicyOf(pairedTour, true, false);

    expect(policy).toBe(WritePolicy.None);
  });

  it('with a tour whose save is paired with a cleanup step on a test tenant, returns TestTenantActions', () => {
    const policy = writePolicyOf(pairedTour, true, true);

    expect(policy).toBe(WritePolicy.TestTenantActions);
  });
});
