import { DEFAULT_TIMING } from '../constants';
import { StepAction } from '../enums/StepAction';
import { StepOutcomeKind } from '../enums/StepOutcomeKind';
import { TargetRole } from '../enums/TargetRole';
import { TourMode } from '../enums/TourMode';
import { WritePolicy } from '../enums/WritePolicy';
import { runStep } from './runStep';
import type { StepRunContext } from './runStep';
import type { TourStep, TourVars } from '../types';

const ROWS = [
  '<div data-row-key="r-1"><a href="/items/r-1" data-testid="row-link" aria-label="First">First</a></div>',
  '<div data-row-key="r-2"><a href="/items/r-2" data-testid="row-link" aria-label="Second">Second</a></div>',
  '<a data-testid="made" href="/items/r-2?view=full">Open what you made</a>',
].join('');

const rememberStep = (over: Partial<TourStep>): TourStep => ({ target: 'made', text: 'Remember', action: StepAction.Remember, remember: 'ref', ...over });

function contextFor(step: TourStep, vars: TourVars = {}, mode = TourMode.Auto): { context: StepRunContext; kept: Record<string, string> } {
  const kept: Record<string, string> = {};
  const context: StepRunContext = {
    step, mode, vars, writePolicy: WritePolicy.None,
    timing: { ...DEFAULT_TIMING, waitMs: 60, cursorMs: 0, typeMs: 5 },
    fetchFile: jest.fn(), navigate: jest.fn(), getPathname: () => '/', isCancelled: () => false, moveCursor: () => Promise.resolve(),
    onRemember: (name, value) => { kept[name] = value; },
  };
  return { context, kept };
}

describe('runStep on a remember step', () => {
  beforeEach(() => {
    document.body.innerHTML = ROWS;
  });

  it('with an attribute and a pattern, keeps the first group under the variable name', async () => {
    const { context, kept } = contextFor(rememberStep({ value: 'href', pattern: '/items/([^/?]+)' }));

    const outcome = await runStep(context);

    expect({ kind: outcome.kind, kept }).toEqual({ kind: StepOutcomeKind.Ready, kept: { ref: 'r-2' } });
  });

  it('with an attribute only an outer element carries, keeps the value of the nearest one', async () => {
    const { context, kept } = contextFor(rememberStep({ target: 'row-link', value: 'data-row-key' }));

    const outcome = await runStep(context);

    expect({ kind: outcome.kind, kept }).toEqual({ kind: StepOutcomeKind.Ready, kept: { ref: 'r-1' } });
  });

  it('without an attribute in Guide mode, keeps the accessible name and presses nothing', async () => {
    const clicks = jest.fn();
    document.body.addEventListener('click', clicks);
    const { context, kept } = contextFor(rememberStep({ target: 'row-link' }), {}, TourMode.Guide);

    await runStep(context);

    expect({ kept, clicks: clicks.mock.calls.length }).toEqual({ kept: { ref: 'First' }, clicks: 0 });
  });

  it('with a pattern that does not match, reports the step missing and keeps nothing', async () => {
    const { context, kept } = contextFor(rememberStep({ value: 'href', pattern: '/orders/(\w+)' }));

    const outcome = await runStep(context);

    expect({ kind: outcome.kind, kept }).toEqual({ kind: StepOutcomeKind.Missing, kept: {} });
  });
});

describe('runStep on a step that uses a remembered value', () => {
  it('with the value in within and testId, acts on the row carrying it, not the first row', async () => {
    document.body.innerHTML = ROWS;
    const acted: string[] = [];
    document.body.addEventListener('click', (event) => { event.preventDefault(); acted.push((event.target as Element).textContent ?? ''); });
    const step: TourStep = { target: { role: TargetRole.Button, name: /\S/, testId: 'row-link', within: '[data-row-key="{ref}"]' }, text: 'Open', action: StepAction.Click };
    document.elementFromPoint = () => document.querySelectorAll('[data-testid="row-link"]')[1] ?? null;
    const { context } = contextFor(step, { ref: 'r-2' });

    const outcome = await runStep({ ...context, writePolicy: WritePolicy.PlainSave });

    expect({ kind: outcome.kind, acted }).toEqual({ kind: StepOutcomeKind.Ready, acted: ['Second'] });
  });
});

describe('runStep safety of remembered values', () => {
  it('with a remembered value in a route, navigates to the URI-encoded value', async () => {
    const step: TourStep = { route: '/items/{ref}', target: 'made', text: 'Go', action: StepAction.None };
    const { context } = contextFor(step);

    await runStep({ ...context, vars: { ref: 'a/../b?x' }, hostVars: {}, remembered: { ref: 'a/../b?x' } });

    expect(context.navigate).toHaveBeenCalledWith('/items/a%2F..%2Fb%3Fx');
  });

  it('with a host var of the same name, keeps the host value in the route', async () => {
    const step: TourStep = { route: '/items/{ref}', target: 'made', text: 'Go', action: StepAction.None };
    const { context } = contextFor(step, { ref: 'host' });

    await runStep({ ...context, vars: { ref: 'kept' }, hostVars: { ref: 'host' }, remembered: { ref: 'kept' } });

    expect(context.navigate).toHaveBeenCalledWith('/items/host');
  });

  it('with a dot segment as the read value, reports the step missing and keeps nothing', async () => {
    document.body.innerHTML = '<a data-testid="made" href="/items/..">x</a>';
    const { context, kept } = contextFor(rememberStep({ value: 'href', pattern: '/items/([^/?]+)' }));

    const outcome = await runStep(context);

    expect({ kind: outcome.kind, kept }).toEqual({ kind: StepOutcomeKind.Missing, kept: {} });
  });
});
