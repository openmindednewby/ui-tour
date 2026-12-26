import { DEFAULT_TIMING } from '../constants';
import { StepAction } from '../enums/StepAction';
import { StepOutcomeKind } from '../enums/StepOutcomeKind';
import { TourMode } from '../enums/TourMode';
import { WritePolicy } from '../enums/WritePolicy';
import type { TourStep } from '../types';
import { runStep } from './runStep';
import type { StepRunContext } from './runStep';

const ACTIONS = [StepAction.Click, StepAction.Type, StepAction.Select, StepAction.Upload];
const CASES = [TourMode.Guide, TourMode.Show, TourMode.Auto].flatMap((mode) => ACTIONS.map((action) => ({ mode, action })));
const EVENTS = ['pointerdown', 'mousedown', 'click', 'input', 'change', 'submit', 'focusin'];
const MARKUP: Record<string, string> = {
  [StepAction.Click]: '<form><button data-testid="target">Send order</button></form>',
  [StepAction.Type]: '<input data-testid="target">',
  [StepAction.Select]: '<select data-testid="target"><option>One</option><option>Two</option></select>',
  [StepAction.Upload]: '<input type="file" data-testid="target">',
};

function contextFor(step: TourStep, mode: TourMode): StepRunContext {
  return {
    step,
    mode,
    vars: {},
    timing: { ...DEFAULT_TIMING, waitMs: 60, cursorMs: 0, typeMs: 0 },
    writePolicy: WritePolicy.RecipeWrites,
    fetchFile: jest.fn().mockResolvedValue({ ok: true, blob: () => Promise.resolve(new Blob(['x'])) }),
    navigate: jest.fn(),
    getPathname: () => '/',
    isCancelled: () => false,
    moveCursor: jest.fn().mockResolvedValue(undefined),
  };
}

async function eventsOfTwoRuns(step: TourStep, mode: TourMode): Promise<string[]> {
  const seen: string[] = [];
  const record = (event: Event): void => void seen.push(event.type);
  EVENTS.forEach((type) => document.addEventListener(type, record, true));
  const first = await runStep(contextFor(step, mode));
  const second = await runStep(contextFor(step, mode));
  EVENTS.forEach((type) => document.removeEventListener(type, record, true));
  return [first.kind, second.kind, ...seen];
}

describe('runStep on a waitForUser step', () => {
  it.each(CASES)('in $mode mode on a $action step run twice with every write allowed, sends no event to the page', async ({ mode, action }) => {
    document.body.innerHTML = MARKUP[action] ?? '';
    const step: TourStep = { target: 'target', text: 'Your turn', action, value: 'Two', waitForUser: true };

    const events = await eventsOfTwoRuns(step, mode);

    expect(events).toEqual([StepOutcomeKind.Ready, StepOutcomeKind.Ready]);
  });

  it('with a flag that is not true or false, still sends no event to the page', async () => {
    document.body.innerHTML = MARKUP[StepAction.Click] ?? '';
    const step: TourStep = { target: 'target', text: 'Your turn', action: StepAction.Click, waitForUser: 'yes' as unknown as boolean };

    const events = await eventsOfTwoRuns(step, TourMode.Auto);

    expect(events).toEqual([StepOutcomeKind.Ready, StepOutcomeKind.Ready]);
  });
});
