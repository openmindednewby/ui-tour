import { WritePolicy } from '../enums/WritePolicy';
import type { Tour } from '../types';
import { isForbiddenClick, isForbiddenWrite, writePolicyOf } from './forbidden';

const tourWith = (over: Partial<Tour>): Tour => ({ id: 't', title: 'T', category: 'C', steps: [], ...over });

describe('isForbiddenClick', () => {
  it.each(['Save', 'Submit', 'Approve', 'Reject', 'Delete', 'Reset', 'Pay', 'Send', 'Publish', 'Save changes', 'delete user'])(
    'with the write control "%s", refuses the click',
    (name) => {
      const allowSave = false;

      const forbidden = isForbiddenClick(name, allowSave);

      expect(forbidden).toBe(true);
    },
  );

  it.each(['Payments', 'Payees', 'Sender list', 'Open', 'Resets log', 'Published events'])('with the safe control "%s", allows the click', (name) => {
    const allowSave = false;

    const forbidden = isForbiddenClick(name, allowSave);

    expect(forbidden).toBe(false);
  });

  it('with allowSave and a plain Save button, allows the click', () => {
    const allowSave = true;

    const forbidden = isForbiddenClick('Save', allowSave);

    expect(forbidden).toBe(false);
  });

  it.each(['Submit', 'Save changes', 'Delete', 'Publish'])('with allowSave and "%s", still refuses the click', (name) => {
    const allowSave = true;

    const forbidden = isForbiddenClick(name, allowSave);

    expect(forbidden).toBe(true);
  });
});

describe('isForbiddenWrite', () => {
  it.each(['\u2192 Send order', '\uf1d8Send order', '\u2714\ufe0f Approve', '[ Delete ]', '\u2013 Pay'])('with the name "%s", ignores what stands before the first letter and refuses', (name) => {
    const policy = WritePolicy.None;

    const forbidden = isForbiddenWrite(name, policy);

    expect(forbidden).toBe(true);
  });

  it.each(['\u2192 Open', '+ Payee', '\u03a0 Send later'])('with the name "%s", allows the click', (name) => {
    const policy = WritePolicy.None;

    const forbidden = isForbiddenWrite(name, policy);

    expect(forbidden).toBe(false);
  });

  it.each(['Save', 'Save changes', 'Save draft', 'Submit', 'Send', 'Publish', 'publish'])('with recipe writes and "%s", allows the click', (name) => {
    const policy = WritePolicy.RecipeWrites;

    const forbidden = isForbiddenWrite(name, policy);

    expect(forbidden).toBe(false);
  });

  it.each(['Delete', 'Reset', 'Reject', 'Approve', 'Pay', 'Save and delete', 'Publish & reset', 'Save payment', 'Send refund', 'Publish site', 'Submit and remove'])('with recipe writes and "%s", still refuses the click', (name) => {
    const policy = WritePolicy.RecipeWrites;

    const forbidden = isForbiddenWrite(name, policy);

    expect(forbidden).toBe(true);
  });

  it.each(['Save', 'Publish', 'Send'])('with no write policy and "%s", refuses the click', (name) => {
    const policy = WritePolicy.None;

    const forbidden = isForbiddenWrite(name, policy);

    expect(forbidden).toBe(true);
  });
});

describe('writePolicyOf', () => {
  it('with a recipe tour that allows writes in an app that allows writes, returns recipe writes', () => {
    const tour = tourWith({ recipe: true, allowWrites: true });

    const policy = writePolicyOf(tour, true);

    expect(policy).toBe(WritePolicy.RecipeWrites);
  });

  it('with allowWrites on a tour not marked recipe, returns no write policy', () => {
    const tour = tourWith({ allowWrites: true });

    const policy = writePolicyOf(tour, true);

    expect(policy).toBe(WritePolicy.None);
  });

  it('with a recipe tour in an app that does not allow writes, returns no write policy', () => {
    const tour = tourWith({ recipe: true, allowWrites: true, allowSave: true });

    const policy = writePolicyOf(tour, false);

    expect(policy).toBe(WritePolicy.None);
  });

  it('with allowSave only, returns plain save', () => {
    const tour = tourWith({ allowSave: true });

    const policy = writePolicyOf(tour, true);

    expect(policy).toBe(WritePolicy.PlainSave);
  });
});
