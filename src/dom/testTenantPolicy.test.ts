import { WritePolicy } from '../enums/WritePolicy';
import type { Tour } from '../types';
import { isForbiddenWrite, writePolicyOf } from './forbidden';

const savingTour: Tour = { id: 'decide', title: 'Decide', category: 'Review', allowSave: true, steps: [] };
const plainTour: Tour = { id: 'look', title: 'Look', category: 'Review', steps: [] };

describe('writePolicyOf', () => {
  it('with an allowSave tour on a host that allows writes and says test tenant, returns TestTenantActions', () => {
    const policy = writePolicyOf(savingTour, true, true);

    expect(policy).toBe(WritePolicy.TestTenantActions);
  });

  it('with an allowSave tour on a host that allows writes but is not a test tenant, returns PlainSave', () => {
    const policy = writePolicyOf(savingTour, true, false);

    expect(policy).toBe(WritePolicy.PlainSave);
  });

  it('with a test tenant whose host does not allow writes, returns None', () => {
    const policy = writePolicyOf(savingTour, false, true);

    expect(policy).toBe(WritePolicy.None);
  });

  it('with a tour without allowSave on a test tenant, returns None', () => {
    const policy = writePolicyOf(plainTour, true, true);

    expect(policy).toBe(WritePolicy.None);
  });
});

describe('isForbiddenWrite', () => {
  it.each(['Approve', 'Reject', 'Save', 'Submit decision', 'Send'])('with %s under TestTenantActions, allows the click', (name) => {
    const forbidden = isForbiddenWrite(name, WritePolicy.TestTenantActions);

    expect(forbidden).toBe(false);
  });

  it.each(['Delete applicant', 'Reset tenant', 'Pay now', 'Publish'])('with %s under TestTenantActions, refuses the click', (name) => {
    const forbidden = isForbiddenWrite(name, WritePolicy.TestTenantActions);

    expect(forbidden).toBe(true);
  });

  it.each([WritePolicy.None, WritePolicy.PlainSave, WritePolicy.RecipeWrites])('with Approve under %s, refuses the click', (policy) => {
    const forbidden = isForbiddenWrite('Approve', policy);

    expect(forbidden).toBe(true);
  });
});
