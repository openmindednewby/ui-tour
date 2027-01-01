import { TargetRole } from '../enums/TargetRole';
import { everyTarget, findTarget } from './findTarget';

describe('findTarget with variables', () => {
  beforeEach(() => {
    document.body.innerHTML = [
      '<div data-key="r-1"><a href="#" data-testid="row">First</a></div>',
      '<div data-key="r-2"><a href="#" data-testid="row">Second</a><span data-testid="note">Second</span></div>',
    ].join('');
  });

  it('with a value that closes the quote, finds nothing instead of matching another row', () => {
    const target = { role: TargetRole.Button, name: /\S/, testId: 'row', within: '[data-key="{ref}"]' };

    const node = findTarget(target, { ref: 'x"],[data-key="r-1' });

    expect(node).toBeNull();
  });

  it('with a value in within, finds the row that carries it', () => {
    const target = { role: TargetRole.Button, name: /\S/, testId: 'row', within: '[data-key="{ref}"]' };

    const node = findTarget(target, { ref: 'r-2' });

    expect(node?.textContent).toBe('Second');
  });

  it('with a Text target and a testId, finds only the node carrying it, like everyTarget', () => {
    const target = { role: TargetRole.Text, name: 'Second', testId: 'note' };

    const found = findTarget(target);

    expect({ found: found?.getAttribute('data-testid'), every: everyTarget(target).map((node) => node.getAttribute('data-testid')) }).toEqual({ found: 'note', every: ['note'] });
  });
});
