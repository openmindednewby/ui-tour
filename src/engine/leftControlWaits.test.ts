import { forgetLeftControl, holdBlur } from '../dom/leftControl';
import { StepAction } from '../enums/StepAction';
import { StepOutcomeKind } from '../enums/StepOutcomeKind';
import type { TourStep } from '../types';
import { acts, clickStep, selectStep, typeStep, uploadStep } from '../__tests__/actHarness';

const LEFT = '<input id="left">';
const SHORT_MS = 30;

let paused = false;
let timers: Array<ReturnType<typeof setTimeout>> = [];

const byId = (id: string): HTMLElement => document.getElementById(id) as HTMLElement;

const whileHeld = async (): Promise<void> => {
  while (paused) await new Promise((resolve) => setTimeout(resolve, 5));
};

function leaveFieldThat(onLeft: () => void): void {
  byId('left').addEventListener('blur', onLeft, { once: true });
  holdBlur(byId('left'));
}

function pauseShortly(): void {
  paused = true;
  timers.push(setTimeout(() => { paused = false; }, SHORT_MS));
}

function watchPause(type: string): boolean[] {
  const actedInPause: boolean[] = [];
  document.addEventListener(type, () => actedInPause.push(paused), { once: true, capture: true });
  return actedInPause;
}

afterEach(() => {
  timers.forEach((timer) => clearTimeout(timer));
  timers = [];
});

describe('a pause that begins while the field the person left is saving', () => {
  beforeEach(() => {
    paused = false;
    forgetLeftControl();
  });

  it.each<{ step: TourStep; event: string; html: string }>([
    { step: clickStep, event: 'mousedown', html: '<button data-testid="t">Check</button>' },
    { step: typeStep, event: 'input', html: '<input data-testid="t">' },
    { step: selectStep, event: 'change', html: '<select data-testid="t"><option value="a">A</option><option value="b">B</option></select>' },
    { step: uploadStep, event: 'change', html: '<input type="file" data-testid="t">' },
  ])('before a $step.action, holds the act until the pause ends', async ({ step, event, html }) => {
    const actedInPause = watchPause(event);

    const { kind } = await acts(LEFT + html, { step, strict: true, whileHeld, while: () => leaveFieldThat(pauseShortly) });

    expect(kind).toBe(StepOutcomeKind.Ready);
    expect(actedInPause).toEqual([false]);
  });

  it('before a menu option is picked, holds the pick until the pause ends', async () => {
    const pickedInPause: boolean[] = [];
    const html = `${LEFT}<button data-testid="t" id="menu" aria-haspopup="menu">State</button><div role="option" data-testid="t-option-b" id="option">Paid</div>`;
    const openMenu = (): void => {
      byId('menu').addEventListener('click', () => leaveFieldThat(pauseShortly));
      byId('option').addEventListener('click', () => pickedInPause.push(paused));
    };

    const { kind } = await acts(html, { step: { ...selectStep, action: StepAction.Select }, strict: true, whileHeld, while: openMenu });

    expect(kind).toBe(StepOutcomeKind.Ready);
    expect(pickedInPause).toEqual([false]);
  });
});

describe('a toast that the field shows when it saves', () => {
  let toast = false;

  const showToast = (): void => {
    toast = true;
    timers.push(setTimeout(() => { toast = false; }, SHORT_MS));
  };

  beforeEach(() => {
    toast = false;
    paused = false;
    forgetLeftControl();
  });

  it('over the button the tour presses next, is waited for', async () => {
    const html = `${LEFT}<button data-testid="t" id="check">Check</button><div id="toast">Saved</div>`;

    const result = await acts(html, { strict: true, hit: () => byId(toast ? 'toast' : 'check'), while: () => leaveFieldThat(showToast) });

    expect(result).toEqual({ kind: StepOutcomeKind.Ready, acted: ['check'] });
  });

  it('over the menu option the tour picks next, is waited for', async () => {
    const html = `${LEFT}<button data-testid="t" id="menu" aria-haspopup="menu">State</button><div role="option" data-testid="t-option-b" id="option">Paid</div><div id="toast">Saved</div>`;
    let isOpen = false;
    const underToast = (): string => (isOpen ? 'option' : 'menu');
    const hit = (): Element => byId(toast ? 'toast' : underToast());
    const openMenu = (): void => byId('menu').addEventListener('click', () => {
      isOpen = true;
      leaveFieldThat(showToast);
    });

    const result = await acts(html, { step: selectStep, strict: true, hit, while: openMenu });

    expect(result).toEqual({ kind: StepOutcomeKind.Ready, acted: ['menu', 'option'] });
  });
});
