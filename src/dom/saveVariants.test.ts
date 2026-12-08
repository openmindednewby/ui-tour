import { WritePolicy } from '../enums/WritePolicy';
import { isForbiddenWrite } from './forbidden';

describe('isForbiddenWrite with a plain save policy', () => {
  it.each(['Save this search', 'Save view', 'Save the filter'])('with the save control "%s", allows the click', (name) => {
    const policy = WritePolicy.PlainSave;

    const forbidden = isForbiddenWrite(name, policy);

    expect(forbidden).toBe(false);
  });

  it.each(['Save changes', 'Save and approve', 'Save role', 'Save this search and send'])('with the control "%s", refuses the click', (name) => {
    const policy = WritePolicy.PlainSave;

    const forbidden = isForbiddenWrite(name, policy);

    expect(forbidden).toBe(true);
  });

  it('without a write policy, refuses "Save this search"', () => {
    const policy = WritePolicy.None;

    const forbidden = isForbiddenWrite('Save this search', policy);

    expect(forbidden).toBe(true);
  });
});
