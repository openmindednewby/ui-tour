import { DEFAULT_TIMING } from '../constants';
import { cursorArrived, cursorGone } from '../dom/cursorGate';
import { isTopmostAt } from '../dom/landing';
import { StepAction } from '../enums/StepAction';
import { StepOutcomeKind } from '../enums/StepOutcomeKind';
import { TourMode } from '../enums/TourMode';
import { WritePolicy } from '../enums/WritePolicy';
import { expectTopmost } from '../playwright/topmost';
import type { TourStep } from '../types';
import { runStep } from './runStep';
import type { StepRunContext } from './runStep';

const BOX = { left: 0, top: 0, width: 40, height: 40, right: 40, bottom: 40, x: 0, y: 0, toJSON: () => ({}) };

const PAGE = `
  <button data-testid="under" aria-label="Open">Open</button>
  <input data-testid="under-field" aria-label="Note" />
  <div id="backdrop" data-testid="modal-backdrop"></div>
  <div role="dialog" aria-modal="true">
    <button data-testid="inside" aria-label="Next">Next</button>
    <input data-testid="inside-field" aria-label="Title" />
  </div>`;

function contextFor(step: TourStep): StepRunContext {
  return {
    step,
    mode: TourMode.Auto,
    vars: {},
    timing: { ...DEFAULT_TIMING, waitMs: 60, cursorMs: 0, typeMs: 0 },
    writePolicy: WritePolicy.TestTenantActions,
    fetchFile: jest.fn(),
    navigate: jest.fn(),
    getPathname: () => '/',
    isCancelled: () => false,
    moveCursor: (point) => {
      cursorArrived(point);
      return Promise.resolve();
    },
  };
}

function byTestId(id: string): HTMLElement {
  return document.querySelector(`[data-testid="${id}"]`) as HTMLElement;
}

function topmostIs(id: string): void {
  document.elementFromPoint = () => byTestId(id);
}

function heardOn(id: string): string[] {
  const heard: string[] = [];
  byTestId(id).addEventListener('click', () => heard.push('click'));
  return heard;
}

describe('runStep under an open modal', () => {
  beforeEach(() => {
    cursorGone();
    document.body.innerHTML = PAGE;
    jest.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(BOX as DOMRect);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    Reflect.deleteProperty(document, 'elementFromPoint');
  });

  it('click on a target under the modal backdrop, is refused and never clicks', async () => {
    topmostIs('modal-backdrop');
    const heard = heardOn('under');

    const outcome = await runStep(contextFor({ target: 'under', text: 'Open', action: StepAction.Click }));

    expect({ kind: outcome.kind, heard }).toEqual({ kind: StepOutcomeKind.Refused, heard: [] });
  });

  it('click on a target inside the open modal, clicks it', async () => {
    topmostIs('inside');
    const heard = heardOn('inside');

    const outcome = await runStep(contextFor({ target: 'inside', text: 'Next', action: StepAction.Click }));

    expect({ kind: outcome.kind, heard }).toEqual({ kind: StepOutcomeKind.Ready, heard: ['click'] });
  });

  it('type into a field under the modal backdrop, is refused and leaves the field empty', async () => {
    topmostIs('modal-backdrop');

    const outcome = await runStep(contextFor({ target: 'under-field', text: 'Note', action: StepAction.Type, value: 'abc' }));

    expect({ kind: outcome.kind, value: (byTestId('under-field') as HTMLInputElement).value }).toEqual({ kind: StepOutcomeKind.Refused, value: '' });
  });

  it('type into a field inside the open modal, types the value', async () => {
    topmostIs('inside-field');

    const outcome = await runStep(contextFor({ target: 'inside-field', text: 'Title', action: StepAction.Type, value: 'abc' }));

    expect({ kind: outcome.kind, value: (byTestId('inside-field') as HTMLInputElement).value }).toEqual({ kind: StepOutcomeKind.Ready, value: 'abc' });
  });
});

describe('isTopmostAt', () => {
  beforeEach(() => {
    document.body.innerHTML = PAGE;
  });

  afterEach(() => {
    Reflect.deleteProperty(document, 'elementFromPoint');
  });

  it.each([
    { top: 'modal-backdrop', expected: false },
    { top: 'under', expected: true },
  ])('with $top topmost at the point, returns $expected', ({ top, expected }) => {
    topmostIs(top);

    const topmost = isTopmostAt(byTestId('under'), { x: 20, y: 20 });

    expect(topmost).toBe(expected);
  });
});

describe('expectTopmost', () => {
  beforeEach(() => {
    document.body.innerHTML = PAGE;
  });

  afterEach(() => {
    Reflect.deleteProperty(document, 'elementFromPoint');
  });

  it.each([
    { top: 'modal-backdrop', expected: 'Tour target is not topmost at its press point; covered by modal-backdrop' },
    { top: 'inside', expected: 'ok' },
  ])('with $top topmost over the inside button, settles as $expected', async ({ top, expected }) => {
    topmostIs(top);
    const node = byTestId('inside');

    const settled = await expectTopmost({ evaluate: (fn, half) => Promise.resolve(fn(node, half)) }).then(() => 'ok', (error: Error) => error.message);

    expect(settled).toBe(expected);
  });
});
