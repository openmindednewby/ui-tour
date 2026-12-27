import { StepOutcomeKind } from '../enums/StepOutcomeKind';
import { acts, clickStep } from '../__tests__/actHarness';

const GONE_MS = 10;
const BUTTON = '<button data-testid="t" id="old">Go</button><div id="toast">Saved</div>';

let paused = false;
let timers: Array<ReturnType<typeof setTimeout>> = [];

const later = (ms: number, run: () => void): void => void timers.push(setTimeout(run, ms));

const whileHeld = async (): Promise<void> => {
  while (paused) await new Promise((resolve) => setTimeout(resolve, 5));
};

function drawButton(id: string): void {
  document.querySelector('[data-testid="t"]')?.remove();
  document.body.insertAdjacentHTML('beforeend', `<button data-testid="t" id="${id}">Go</button>`);
}

function pauseWhileGone(pauseMs: number, backMs: number): void {
  document.getElementById('old')?.remove();
  later(GONE_MS, () => { paused = true; });
  later(backMs, () => drawButton('new'));
  later(pauseMs, () => { paused = false; });
}

describe('a click step whose button is replaced while the cursor moves', () => {
  beforeEach(() => {
    paused = false;
  });

  afterEach(() => {
    timers.forEach((timer) => clearTimeout(timer));
    timers = [];
  });

  it('when the person pauses before the new button is there, presses it only after the pause', async () => {
    const pressedInPause: boolean[] = [];
    document.addEventListener('click', () => pressedInPause.push(paused), { once: true });

    const { kind, acted } = await acts(BUTTON, { step: { ...clickStep, wait: 2000 }, strict: true, whileHeld, while: () => pauseWhileGone(500, 2 * GONE_MS) });

    expect({ kind, acted, pressedInPause }).toEqual({ kind: StepOutcomeKind.Ready, acted: ['new'], pressedInPause: [false] });
  });

  it('when the pause is longer than the wait of the step, still finds the new button', async () => {
    const { kind, acted } = await acts(BUTTON, { step: { ...clickStep, wait: 100 }, strict: true, whileHeld, while: () => pauseWhileGone(400, 300) });

    expect({ kind, acted }).toEqual({ kind: StepOutcomeKind.Ready, acted: ['new'] });
  });

  it('when a toast lies over the new button, waits for the toast to go', async () => {
    let isToastUp = true;
    const hit = (): Element | null => document.getElementById(isToastUp ? 'toast' : 'new');
    const replaceUnderToast = (): void => {
      document.getElementById('old')?.remove();
      later(GONE_MS, () => drawButton('new'));
      later(500, () => { isToastUp = false; });
    };

    const { kind, acted } = await acts(BUTTON, { step: { ...clickStep, wait: 2000 }, strict: true, hit, while: replaceUnderToast });

    expect({ kind, acted }).toEqual({ kind: StepOutcomeKind.Ready, acted: ['new'] });
  });

  it('when it is replaced again and again under a cover, gives up after the wait of the step', async () => {
    const redraw = (): void => {
      drawButton('new');
      later(GONE_MS, redraw);
    };

    const { kind, acted } = await acts(BUTTON, { step: { ...clickStep, wait: 200 }, strict: true, hit: 'toast', while: redraw });

    expect({ kind, acted }).toEqual({ kind: StepOutcomeKind.Refused, acted: [] });
  });
});
