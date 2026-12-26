import { DEFAULT_TIMING } from '../constants';
import { runStep } from '../engine/runStep';
import type { StepRunContext } from '../engine/runStep';
import { StepAction } from '../enums/StepAction';
import { StepOutcomeKind } from '../enums/StepOutcomeKind';
import { TourMode } from '../enums/TourMode';
import { WritePolicy } from '../enums/WritePolicy';
import type { StepTarget, TourStep } from '../types';

export const clickStep: TourStep = { target: 't', text: 'Press', action: StepAction.Click };
export const typeStep: TourStep = { target: 't', text: 'Type', action: StepAction.Type, value: 'abc' };
export const selectStep: TourStep = { target: 't', text: 'Pick', action: StepAction.Select, value: 'b', readSafe: true };
export const uploadStep: TourStep = { target: 't', text: 'File', action: StepAction.Upload, value: 'https://files.example.test/a.png' };

interface Setup {
  step?: TourStep;
  waiting?: StepTarget[];
  strict?: boolean;
  hit?: string | (() => Element | null);
  whileHeld?: () => Promise<void>;
  while?: () => void;
  policy?: WritePolicy;
}

function contextFor({ step = clickStep, waiting = [], strict = false, while: whileMoving = () => undefined, policy = WritePolicy.None, whileHeld }: Setup): StepRunContext {
  const waitingSteps = waiting.map((target): TourStep => ({ target, text: 'Your turn', action: StepAction.Click, waitForUser: true }));
  return {
    step,
    mode: TourMode.Auto,
    vars: {},
    timing: { ...DEFAULT_TIMING, waitMs: 60, cursorMs: 0, typeMs: 5 },
    writePolicy: policy,
    currentRules: () => ({ step, writePolicy: policy, waitingSteps, strict: strict || waiting.length > 0 }),
    fetchFile: jest.fn().mockResolvedValue({ ok: true, blob: () => Promise.resolve(new Blob(['x'])) }),
    navigate: jest.fn(),
    getPathname: () => '/',
    isCancelled: () => false,
    whileHeld,
    moveCursor: () => Promise.resolve(whileMoving()),
  };
}

export async function acts(html: string, setup: Setup = {}): Promise<{ kind: StepOutcomeKind; acted: string[] }> {
  document.body.innerHTML = html;
  const acted: string[] = [];
  ['click', 'input', 'change'].forEach((type) => document.body.addEventListener(type, (event) => acted.push((event.target as Element).id), { signal: stop.signal }));
  const { hit } = setup;
  if (hit !== undefined) document.elementFromPoint = typeof hit === 'string' ? () => document.getElementById(hit) : hit;
  const outcome = await runStep(contextFor(setup));
  return { kind: outcome.kind, acted };
}

export let stop = new AbortController();

beforeEach(() => {
  stop = new AbortController();
});

afterEach(() => {
  stop.abort();
  Reflect.deleteProperty(document, 'elementFromPoint');
});
