import { selectOf } from './select';

const mount = (): HTMLSelectElement => {
  document.body.innerHTML = '<div data-testid="role"><select><option value="admin">Admin</option><option value="auditor">Auditor (read)</option></select></div>';
  return document.querySelector('select') as HTMLSelectElement;
};

describe('selectOf', () => {
  it('with a wrapper around a select, returns the select', () => {
    const select = mount();

    const found = selectOf(document.querySelector('[data-testid="role"]') as Element);

    expect(found).toBe(select);
  });

  it('with a target that holds no select, returns null', () => {
    document.body.innerHTML = '<button>Open</button>';

    const found = selectOf(document.querySelector('button') as Element);

    expect(found).toBeNull();
  });
});
