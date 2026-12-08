import { chooseOption, selectOf } from './select';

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

describe('chooseOption', () => {
  it('with an option value, picks it and fires change once', () => {
    const select = mount();
    const onChange = jest.fn();
    select.addEventListener('change', onChange);

    const done = chooseOption(select, 'auditor');

    expect({ done, value: select.value, changes: onChange.mock.calls.length }).toEqual({ done: true, value: 'auditor', changes: 1 });
  });

  it('with an option label in other case, picks that option', () => {
    const select = mount();

    const done = chooseOption(select, 'auditor (READ)');

    expect({ done, value: select.value }).toEqual({ done: true, value: 'auditor' });
  });

  it('with no matching option, leaves the value and fires nothing', () => {
    const select = mount();
    const onChange = jest.fn();
    select.addEventListener('change', onChange);

    const done = chooseOption(select, 'owner');

    expect({ done, value: select.value, changes: onChange.mock.calls.length }).toEqual({ done: false, value: 'admin', changes: 0 });
  });
});
