import { StepOutcomeKind } from '../enums/StepOutcomeKind';
import { TargetRole } from '../enums/TargetRole';
import type { StepTarget } from '../types';
import { acts, selectStep } from '../__tests__/actHarness';

const { Ready, Refused } = StepOutcomeKind;
const place: StepTarget = { role: TargetRole.Button, name: 'Place order' };

describe('a control linked to the target of a waiting step', () => {
  it.each<{ why: string; html: string; waiting: StepTarget }>([
    { why: 'a label whose button is the waiting target', html: '<label data-testid="t" for="send">Order now</label><button id="send">Place order</button>', waiting: place },
    { why: 'a button whose label is the waiting target', html: '<label data-testid="turn" for="send">Your turn</label><button id="send" data-testid="t">Go</button>', waiting: 'turn' },
    { why: 'a part of a button that holds the waiting target', html: '<div role="button"><b data-testid="turn">Place</b><i data-testid="t">Details</i></div>', waiting: 'turn' },
  ])('when the step clicks $why, sends nothing', async ({ html, waiting }) => {
    const result = await acts(html, { waiting: [waiting] });

    expect(result).toEqual({ kind: Refused, acted: [] });
  });

  it.each([
    { why: 'a clickable backdrop', html: '<div role="button"><div role="dialog"><button data-testid="t" id="b">Check</button><button>Place order</button></div></div>' },
    { why: 'a focusable panel', html: '<div role="tabpanel" tabindex="0"><button data-testid="t" id="b">Check</button><button>Place order</button></div>' },
  ])('when only $why holds both, clicks the other button', async ({ html }) => {
    const result = await acts(html, { waiting: [place] });

    expect(result).toEqual({ kind: Ready, acted: ['b'] });
  });
});

describe('a toast over the target in a tour with new flags', () => {
  const button = '<button data-testid="t" id="b">Open</button><div id="toast">Saved</div>';
  const toastUntil = (isGone: () => boolean, under: string) => (): Element | null => document.getElementById(isGone() ? under : 'toast');

  it('when it goes away in time, clicks after it', async () => {
    const start = performance.now();
    const hit = toastUntil(() => performance.now() - start > 30, 'b');

    const result = await acts(button, { strict: true, hit });

    expect(result).toEqual({ kind: Ready, acted: ['b'] });
  });

  it('when it goes away while the tour is paused, clicks only after the pause', async () => {
    let paused = true;
    const pressedInPause: boolean[] = [];
    document.addEventListener('mousedown', () => pressedInPause.push(paused), { once: true });
    const whileHeld = async (): Promise<void> => {
      await new Promise((resolve) => setTimeout(resolve, 40));
      paused = false;
    };

    const result = await acts(button, { strict: true, hit: toastUntil(() => !paused, 'b'), whileHeld });

    expect(result.kind).toBe(Ready);
    expect(pressedInPause).toEqual([false]);
  });

  it('when it lies over a menu option for a moment, picks the option after it', async () => {
    const html = '<button data-testid="t" id="menu" aria-haspopup="menu">State</button><div role="option" data-testid="t-option-b" id="option">Paid</div><div id="toast">Saved</div>';
    let looks = 0;
    const hit = (): Element | null => {
      looks += 1;
      if (looks <= 2) return document.getElementById('menu');
      return document.getElementById(looks <= 3 ? 'toast' : 'option');
    };

    const result = await acts(html, { step: selectStep, strict: true, hit });

    expect(result).toEqual({ kind: Ready, acted: ['menu', 'option'] });
  });
});
