import { chooseMenuOption } from './menuSelect';
import type { MenuPick } from './menuSelect';
import { cursorArrived } from './cursorGate';
import { centreOf, dispatchClick } from './pointer';

const WAIT_MS = 300;

function pickOf(wanted: string): MenuPick {
  const press = (control: Element): Promise<boolean> => {
    cursorArrived(centreOf(control));
    dispatchClick(control, centreOf(control));
    return Promise.resolve(true);
  };
  return { wanted, waitMs: WAIT_MS, isCancelled: () => false, press };
}

function mountMenuSelect(): jest.Mock {
  document.body.innerHTML = '<div data-testid="doc"><div role="button" aria-haspopup="listbox" data-testid="doc-trigger">Passport</div></div><div id="portal"></div>';
  const picked = jest.fn();
  document.querySelector('[data-testid="doc-trigger"]')?.addEventListener('click', () => {
    const portal = document.getElementById('portal') as HTMLElement;
    portal.innerHTML = '<div role="option" data-testid="doc-option-passport">Passport</div><div role="option" data-testid="doc-option-identity_card">ID card</div>';
    portal.querySelectorAll('[role="option"]').forEach((option) => option.addEventListener('click', () => picked(option.getAttribute('data-testid'))));
  });
  return picked;
}

describe('chooseMenuOption', () => {
  it('with a wrapper around a menu trigger and an option value, opens the menu and presses that option', async () => {
    const picked = mountMenuSelect();

    const chosen = await chooseMenuOption(document.querySelector('[data-testid="doc"]') as Element, pickOf('identity_card'));

    expect([chosen, picked.mock.calls]).toEqual([true, [['doc-option-identity_card']]]);
  });

  it('with an option label, presses the option that shows it', async () => {
    const picked = mountMenuSelect();

    const chosen = await chooseMenuOption(document.querySelector('[data-testid="doc"]') as Element, pickOf('ID card'));

    expect([chosen, picked.mock.calls]).toEqual([true, [['doc-option-identity_card']]]);
  });

  it('with a value no option carries, returns false and presses nothing', async () => {
    const picked = mountMenuSelect();

    const chosen = await chooseMenuOption(document.querySelector('[data-testid="doc"]') as Element, pickOf('driving_licence'));

    expect([chosen, picked.mock.calls.length]).toEqual([false, 0]);
  });

  it('with a target that has no menu trigger, returns false', async () => {
    document.body.innerHTML = '<div data-testid="doc"><span>Passport</span></div>';

    const chosen = await chooseMenuOption(document.querySelector('[data-testid="doc"]') as Element, pickOf('passport'));

    expect(chosen).toBe(false);
  });
});
