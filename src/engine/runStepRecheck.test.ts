import { DEFAULT_TIMING } from '../constants';
import { StepAction } from '../enums/StepAction';
import { StepOutcomeKind } from '../enums/StepOutcomeKind';
import { TourMode } from '../enums/TourMode';
import { WritePolicy } from '../enums/WritePolicy';
import type { TourStep } from '../types';
import { runStep } from './runStep';
import type { StepRunContext } from './runStep';

const clickStep: TourStep = { target: 'target', text: 'Press', action: StepAction.Click };
const selectStep: TourStep = { target: 'target', text: 'Pick', action: StepAction.Select, value: 'b', readSafe: true };
const uploadStep: TourStep = { target: 'target', text: 'File', action: StepAction.Upload, value: 'https://files.example.test/a.png' };

function page(html: string): void {
  document.body.innerHTML = html;
}

function relabel(name: string): void {
  document.querySelector('[data-testid="target"]')?.setAttribute('aria-label', name);
}

function contextFor(step: TourStep, whileMoving: () => void, over: Partial<StepRunContext> = {}): StepRunContext {
  return {
    step,
    mode: TourMode.Auto,
    vars: {},
    timing: { ...DEFAULT_TIMING, waitMs: 60, cursorMs: 0, typeMs: 0 },
    writePolicy: WritePolicy.None,
    fetchFile: jest.fn(),
    navigate: jest.fn(),
    getPathname: () => '/',
    isCancelled: () => false,
    moveCursor: () => Promise.resolve(whileMoving()),
    ...over,
  };
}

function eventsDuring(type: string): Event[] {
  const seen: Event[] = [];
  document.body.addEventListener(type, (event) => seen.push(event), { once: true });
  return seen;
}

describe('runStep when the target changes before the action', () => {
  it.each(['Send', 'Send (3)', 'Place order'])('with a button relabelled to "%s", refuses the click', async (name) => {
    page('<button data-testid="target">Check</button>');
    const clicks = eventsDuring('click');

    const outcome = await runStep(contextFor(clickStep, () => relabel(name)));

    expect(outcome).toMatchObject({ kind: StepOutcomeKind.Refused, name });
    expect(clicks).toHaveLength(0);
  });

  it.each([
    ['Orders', 'Orders (3)'],
    ['Inbox 2', 'Inbox 5'],
    ['Inbox', 'Inbox7'],
    ['Alerts 9', 'Alerts 99+'],
  ])('with only the trailing count changed from "%s" to "%s", still clicks', async (before, after) => {
    page(`<button data-testid="target" aria-label="${before}"></button>`);
    const clicks = eventsDuring('click');

    const outcome = await runStep(contextFor(clickStep, () => relabel(after)));

    expect(outcome.kind).toBe(StepOutcomeKind.Ready);
    expect(clicks).toHaveLength(1);
  });

  it.each([
    ['Order 1042', 'Order 1043'],
    ['Order P-12', 'Order P-13'],
    ['Orders (3)', 'Invoices (3)'],
    ['2 orders', '3 orders'],
  ])('with more than a trailing count changed from "%s" to "%s", refuses the click', async (before, after) => {
    page(`<button data-testid="target" aria-label="${before}"></button>`);
    const clicks = eventsDuring('click');

    const outcome = await runStep(contextFor(clickStep, () => relabel(after)));

    expect(outcome.kind).toBe(StepOutcomeKind.Refused);
    expect(clicks).toHaveLength(0);
  });

  it('with a button replaced by another node, refuses the click', async () => {
    page('<button data-testid="target">Check</button>');
    const clicks = eventsDuring('click');

    const outcome = await runStep(contextFor(clickStep, () => page('<button data-testid="target">Send</button>')));

    expect(outcome).toMatchObject({ kind: StepOutcomeKind.Refused, name: 'Send' });
    expect(clicks).toHaveLength(0);
  });

  it('with a checkbox replaced by a button of the same name, refuses the click', async () => {
    page('<input type="checkbox" data-testid="target" aria-label="Send copies">');
    const clicks = eventsDuring('click');

    const outcome = await runStep(contextFor(clickStep, () => page('<button data-testid="target" aria-label="Send copies"></button>')));

    expect(outcome.kind).toBe(StepOutcomeKind.Refused);
    expect(clicks).toHaveLength(0);
  });

  it('with a button replaced by one of the same name, clicks the live one', async () => {
    page('<button data-testid="target">Check</button>');
    const clicks = eventsDuring('click');

    const outcome = await runStep(contextFor(clickStep, () => page('<button data-testid="target">Check</button>')));

    expect(outcome.kind).toBe(StepOutcomeKind.Ready);
    expect(clicks).toHaveLength(1);
  });

  it('with a select relabelled to a write control, refuses the pick', async () => {
    page('<select data-testid="target" aria-label="Filter"><option value="a">A</option><option value="b">B</option></select>');

    const outcome = await runStep(contextFor(selectStep, () => relabel('Send to')));

    expect(outcome.kind).toBe(StepOutcomeKind.Refused);
    expect(document.querySelector('select')?.value).toBe('a');
  });

  it('with a select replaced by another node, picks in the live one', async () => {
    const markup = '<select data-testid="target" aria-label="Filter"><option value="a">A</option><option value="b">B</option></select>';
    page(markup);

    const outcome = await runStep(contextFor(selectStep, () => page(markup)));

    expect(outcome.kind).toBe(StepOutcomeKind.Ready);
    expect(document.querySelector('select')?.value).toBe('b');
  });

  it('with an upload target relabelled while the file loads, refuses the file', async () => {
    page('<input type="file" data-testid="target" aria-label="Logo">');
    const changes = eventsDuring('change');
    const fetchFile = jest.fn().mockImplementation(() => {
      relabel('Contract');
      return Promise.resolve({ ok: true, blob: () => Promise.resolve(new Blob(['x'])) });
    });

    const outcome = await runStep(contextFor(uploadStep, () => undefined, { fetchFile }));

    expect(outcome.kind).toBe(StepOutcomeKind.Refused);
    expect(changes).toHaveLength(0);
  });
});
