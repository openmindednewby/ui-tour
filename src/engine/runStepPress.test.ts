import { acts, stop } from '../__tests__/actHarness';
import { StepAction } from '../enums/StepAction';
import { StepOutcomeKind } from '../enums/StepOutcomeKind';
import { PressKey } from '../enums/PressKey';
import { WritePolicy } from '../enums/WritePolicy';
import type { TourStep } from '../types';

const pressStep = (value: string, readSafe?: boolean): TourStep => ({ target: 't', text: 'Close', action: StepAction.Press, value, readSafe });
const MENU = '<div id="m" data-testid="t" role="menu" tabindex="-1"><button id="i" role="menuitem">Rename</button></div>';
const FORM = '<form id="f"><input id="q" data-testid="t" aria-label="Search" type="text"></form>';
const PUBLISH_FIELD = '<form id="f"><input id="q" data-testid="t" aria-label="Publish listing" type="text"></form>';

interface Heard {
  keys: string[];
  submits: number;
}

function listen(preventEnter = false): Heard {
  const heard: Heard = { keys: [], submits: 0 };
  document.addEventListener('keydown', (event) => {
    heard.keys.push(`${(event.target as Element).id}:${event.key}`);
    if (preventEnter && event.key === PressKey.Enter) event.preventDefault();
  }, { signal: stop.signal });
  document.addEventListener('submit', (event) => {
    event.preventDefault();
    heard.submits += 1;
  }, { signal: stop.signal });
  return heard;
}

async function pressIn(html: string, step: TourStep, policy: WritePolicy, focusId?: string, preventEnter = false): Promise<{ kind: StepOutcomeKind } & Heard> {
  const heard = listen(preventEnter);
  const whileHeld = (): Promise<void> => {
    if (focusId !== undefined) focus(focusId);
    return Promise.resolve();
  };
  const result = await acts(html, { step, policy, whileHeld });
  return { kind: result.kind, ...heard };
}

function focus(id: string): void {
  const node = document.getElementById(id);
  if (node instanceof HTMLElement) node.focus();
}

describe('runStep on a press step', () => {
  it('with Escape and no write policy, sends the key to the target', async () => {
    const step = pressStep(PressKey.Escape);

    const result = await pressIn(MENU, step, WritePolicy.None);

    expect(result).toEqual({ kind: StepOutcomeKind.Ready, keys: ['m:Escape'], submits: 0 });
  });

  it('with the focus on an element inside the target, sends the key to the focused element', async () => {
    const step = pressStep(PressKey.Escape);

    const result = await pressIn(MENU, step, WritePolicy.None, 'i');

    expect(result.keys).toEqual(['i:Escape']);
  });

  it('with Enter and no write policy and no readSafe, refuses and sends nothing', async () => {
    const step = pressStep(PressKey.Enter);

    const result = await pressIn(FORM, step, WritePolicy.None);

    expect(result).toEqual({ kind: StepOutcomeKind.Refused, keys: [], submits: 0 });
  });

  it('with Enter marked readSafe in a single-line form field, sends the key and submits the form', async () => {
    const step = pressStep(PressKey.Enter, true);

    const result = await pressIn(FORM, step, WritePolicy.None);

    expect(result).toEqual({ kind: StepOutcomeKind.Ready, keys: ['q:Enter'], submits: 1 });
  });

  it('with Enter whose keydown a handler prevents, does not submit the form', async () => {
    const step = pressStep(PressKey.Enter);

    const result = await pressIn(FORM, step, WritePolicy.PlainSave, undefined, true);

    expect(result).toEqual({ kind: StepOutcomeKind.Ready, keys: ['q:Enter'], submits: 0 });
  });

  it('with Enter on a field named as a forbidden write under plain save, refuses', async () => {
    const step = pressStep(PressKey.Enter);

    const result = await pressIn(PUBLISH_FIELD, step, WritePolicy.PlainSave);

    expect(result).toEqual({ kind: StepOutcomeKind.Refused, keys: [], submits: 0 });
  });

  it('with an unknown key, fails as a missing target and sends nothing', async () => {
    const step = pressStep('Space');

    const result = await pressIn(MENU, step, WritePolicy.PlainSave);

    expect(result).toEqual({ kind: StepOutcomeKind.Missing, keys: [], submits: 0 });
  });
});
