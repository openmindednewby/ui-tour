import { DEFAULT_TIMING } from '../constants';
import { StepAction } from '../enums/StepAction';
import { StepOutcomeKind } from '../enums/StepOutcomeKind';
import { TargetRole } from '../enums/TargetRole';
import { TourMode } from '../enums/TourMode';
import { WritePolicy } from '../enums/WritePolicy';
import type { StepTarget, TourStep } from '../types';
import { runStep } from './runStep';
import type { StepRunContext } from './runStep';

const { Ready, Refused, Missing } = StepOutcomeKind;
const clickStep: TourStep = { target: 't', text: 'Press', action: StepAction.Click };
const typeStep: TourStep = { target: 't', text: 'Type', action: StepAction.Type, value: 'abc' };
const selectStep: TourStep = { target: 't', text: 'Pick', action: StepAction.Select, value: 'b', readSafe: true };
const uploadStep: TourStep = { target: 't', text: 'File', action: StepAction.Upload, value: 'https://files.example.test/a.png' };

interface Setup {
  step?: TourStep;
  waiting?: StepTarget[];
  strict?: boolean;
  hit?: string;
  while?: () => void;
  policy?: WritePolicy;
}

function contextFor({ step = clickStep, waiting = [], strict = false, while: whileMoving = () => undefined, policy = WritePolicy.None }: Setup): StepRunContext {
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
    moveCursor: () => Promise.resolve(whileMoving()),
  };
}

async function acts(html: string, setup: Setup = {}): Promise<{ kind: StepOutcomeKind; acted: string[] }> {
  document.body.innerHTML = html;
  const acted: string[] = [];
  ['click', 'input', 'change'].forEach((type) => document.body.addEventListener(type, (event) => acted.push((event.target as Element).id), { signal: stop.signal }));
  if (setup.hit !== undefined) document.elementFromPoint = () => document.getElementById(setup.hit ?? '');
  const outcome = await runStep(contextFor(setup));
  return { kind: outcome.kind, acted };
}

let stop = new AbortController();

beforeEach(() => {
  stop = new AbortController();
});

afterEach(() => {
  stop.abort();
  Reflect.deleteProperty(document, 'elementFromPoint');
});

const place: StepTarget = { role: TargetRole.Button, name: 'Place order' };

describe('A: the target of a waiting step', () => {
  it.each<{ why: string; html: string; waiting: StepTarget }>([
    { why: 'is the target by another key', html: '<button data-testid="t" id="b">Place order</button>', waiting: place },
    { why: 'sits inside the target by its test id', html: '<button data-testid="t" id="b"><span data-testid="place">Place order</span></button>', waiting: 'place' },
    { why: 'holds the target', html: '<section data-testid="form"><button data-testid="t" id="b">Next</button></section>', waiting: 'form' },
    { why: 'is named by text', html: '<button data-testid="t" id="b">Place order</button>', waiting: { role: TargetRole.Text, name: 'Place order' } },
    { why: 'is named by a title', html: '<button data-testid="t" id="b" title="Place order"><i></i></button>', waiting: place },
    { why: 'is a later one of the same name', html: '<button data-testid="t" id="b">Place order</button>', waiting: { role: TargetRole.Button, name: 'Place order', nth: 3 } },
    { why: 'got a count since', html: '<button data-testid="t" id="b">Place order (2)</button>', waiting: place },
  ])('when it $why, refuses the click', async ({ html, waiting }) => {
    const result = await acts(html, { waiting: [waiting] });

    expect(result).toEqual({ kind: Refused, acted: [] });
  });

  it.each([
    { step: typeStep, html: '<div data-testid="turn"><input data-testid="t" id="x"></div>' },
    { step: selectStep, html: '<div data-testid="turn"><select data-testid="t" id="x"><option value="a">A</option><option value="b">B</option></select></div>' },
    { step: uploadStep, html: '<div data-testid="turn"><input type="file" data-testid="t" id="x"></div>' },
  ])('when it holds the target of a $step.action step, does not act', async ({ step, html }) => {
    const result = await acts(html, { step, waiting: ['turn'] });

    expect(result).toEqual({ kind: Refused, acted: [] });
  });

  it('when it is another element, lets the click through', async () => {
    const result = await acts('<button data-testid="t" id="b">Next</button><button>Place order</button>', { waiting: [place] });

    expect(result).toEqual({ kind: Ready, acted: ['b'] });
  });
});

describe('B: what the browser would hit', () => {
  it.each([
    { why: 'a harmless button inside', html: '<div data-testid="t">Card<button id="in">Open</button></div>', hit: 'in' },
    { why: 'a button beside the Send button', html: '<div data-testid="t"><button>Send order</button><button id="in">Cancel order</button>text</div>', hit: 'in' },
    { why: 'a focusable part', html: '<div data-testid="t">Card<div id="in" tabindex="0">Open</div></div>', hit: 'in' },
    { why: 'a part with a hand cursor', html: '<div data-testid="t">Card<div id="in" style="cursor: pointer">Open</div></div>', hit: 'in' },
    { why: 'one of two switches', html: '<div data-testid="t"><input type="checkbox" id="in"><input type="checkbox"></div>', hit: 'in' },
    { why: 'a Save button beside the only switch', html: '<div data-testid="t"><input type="checkbox"><button id="in">Save</button></div>', hit: 'in' },
  ])('when it is $why, refuses the click', async ({ html, hit }) => {
    const result = await acts(html, { hit });

    expect(result).toEqual({ kind: Refused, acted: [] });
  });

  it.each([
    { why: 'a plain part of the target', html: '<button data-testid="t"><b id="in">Open</b></button>', hit: 'in', acted: 'in' },
    { why: 'the only switch of the target', html: '<div data-testid="t">Notify<input type="checkbox" id="in"></div>', hit: 'in', acted: 'in' },
    { why: 'the only menu trigger of the target', html: '<div data-testid="t"><button id="in" aria-haspopup="menu">More</button></div>', hit: 'in', acted: 'in' },
  ])('when it is $why, clicks it', async ({ html, hit, acted }) => {
    const result = await acts(html, { hit });

    expect(result.kind).toBe(Ready);
    expect(result.acted[0]).toBe(acted);
  });

  it.each([
    { why: 'takes the pointer', style: '', acted: 'in' },
    { why: 'ignores the pointer', style: 'pointer-events: none', acted: 'row' },
  ])('when it is the row of a switch that $why, clicks $acted', async ({ style, acted }) => {
    const result = await acts(`<div data-testid="t" id="row">Notify<input type="checkbox" id="in" style="${style}"></div>`, { hit: 'row' });

    expect(result.kind).toBe(Ready);
    expect(result.acted[0]).toBe(acted);
  });

  it('when something else covers the target of a tour with new flags, refuses', async () => {
    const result = await acts('<button data-testid="t">Open</button><div id="toast">Saved</div>', { hit: 'toast', strict: true });

    expect(result).toEqual({ kind: Refused, acted: [] });
  });

  it('when something else covers the target of a tour without new flags, clicks the target itself', async () => {
    const result = await acts('<button data-testid="t" id="b">Open</button><div id="toast">Saved</div>', { hit: 'toast' });

    expect(result).toEqual({ kind: Ready, acted: ['b'] });
  });
});

describe('C: controls around the target', () => {
  it.each([
    { why: 'a Send button', html: '<div role="button" aria-label="Send order"><button data-testid="t">Details</button></div>' },
    { why: 'a Send button further out', html: '<div role="button" aria-label="Send order"><div tabindex="0" role="group"><button data-testid="t">Details</button></div></div>' },
    { why: 'a pressable without a role that says Send', html: '<div tabindex="0">Send order <span data-testid="t">now</span></div>' },
    { why: 'a button without a name', html: '<button><i data-testid="t"></i></button>' },
    { why: 'the label of a Send button', html: '<label>Go <span data-testid="t">now</span><input type="submit" value="Send"></label>' },
  ])('when one is $why, refuses the click', async ({ html }) => {
    const result = await acts(html);

    expect(result).toEqual({ kind: Refused, acted: [] });
  });

  it.each([
    { why: 'a named card', html: '<a href="#x" aria-label="Order 7"><span data-testid="t" id="b">Order 7</span></a>' },
    { why: 'a clickable backdrop of a dialog that asks to delete', html: '<div role="button"><div role="dialog">Delete order?<button data-testid="t" id="b">Keep it</button></div></div>' },
    { why: 'a focusable panel whose text begins with Save', html: '<div role="tabpanel" tabindex="0">Save time with filters <button data-testid="t" id="b">Open</button></div>' },
  ])('when one is $why, clicks', async ({ html }) => {
    const result = await acts(html);

    expect(result).toEqual({ kind: Ready, acted: ['b'] });
  });
});

describe('D: names', () => {
  it.each([
    { why: 'aria-labelledby', html: '<span id="l1">Send</span><span id="l2">order</span><button data-testid="t" aria-labelledby="l1 l2">Go</button>' },
    { why: 'an image', html: '<button data-testid="t"><img alt="Send order"></button>' },
    { why: 'the title', html: '<button data-testid="t" title="Send order"></button>' },
    { why: 'two parts without a space', html: '<button data-testid="t"><span>Send</span><span>order</span></button>' },
    { why: 'nothing at all', html: '<button data-testid="t"><i></i></button>' },
  ])('with a button named by $why, refuses the click', async ({ html }) => {
    const result = await acts(html);

    expect(result).toEqual({ kind: Refused, acted: [] });
  });

  it.each([
    { why: 'type', step: typeStep, html: '<label>Note <input data-testid="t" id="x"></label>' },
    { why: 'select', step: selectStep, html: '<label>State <select data-testid="t" id="x"><option value="a">A</option><option value="b">B</option></select></label>' },
    { why: 'click', step: clickStep, html: '<label>Notify <input type="checkbox" data-testid="t" id="x"></label>' },
  ])('with a field inside its own label, does the $why', async ({ step, html }) => {
    const result = await acts(html, { step });

    expect(result.kind).toBe(Ready);
    expect(result.acted[0]).toBe('x');
  });

  it('with a select whose first option is Delete all, picks the wanted option', async () => {
    const result = await acts('<select data-testid="t" id="s"><option value="a">Delete all</option><option value="b">Paid</option></select>', { step: selectStep });

    expect(result).toEqual({ kind: Ready, acted: ['s', 's'] });
  });
});

const rename = (name: string) => (): void => document.querySelector('[data-testid="t"]')?.setAttribute('aria-label', name);
const replaceWith = (html: string) => (): void => {
  document.body.innerHTML = html;
};

describe('E: a name that changes in a tour with new flags', () => {
  it.each([
    { before: 'Order 12', after: 'Order 13', role: 'button' },
    { before: 'Inbox 2', after: 'Inbox 5', role: 'button' },
    { before: 'Check', after: 'Place order', role: 'button' },
    { before: 'Orders (3)', after: 'Invoices (3)', role: 'tab' },
  ])('from "$before" to "$after" on a $role, refuses the click', async ({ before, after, role }) => {
    const result = await acts(`<div role="${role}" data-testid="t" aria-label="${before}"></div>`, { strict: true, while: rename(after) });

    expect(result).toEqual({ kind: Refused, acted: [] });
  });

  it.each([
    { before: 'Orders', after: 'Orders (3)', role: 'button' },
    { before: 'Inbox 2', after: 'Inbox 5', role: 'tab' },
    { before: 'Alerts', after: 'Alerts 99+', role: 'menuitem' },
  ])('from "$before" to "$after" on a $role, still clicks', async ({ before, after, role }) => {
    const result = await acts(`<div role="${role}" id="b" data-testid="t" aria-label="${before}"></div>`, { strict: true, while: rename(after) });

    expect(result).toEqual({ kind: Ready, acted: ['b'] });
  });

  it('on another node with only the count changed, refuses the click', async () => {
    const result = await acts('<button data-testid="t">Orders (2)</button>', { strict: true, while: replaceWith('<button data-testid="t">Orders (3)</button>') });

    expect(result).toEqual({ kind: Refused, acted: [] });
  });
});

describe('F: a name that changes in a tour without new flags', () => {
  it.each([
    { after: 'Daily limit 10,000 USDT', kind: Ready },
    { after: 'Send order', kind: Refused },
  ])('to "$after" on the same node, answers $kind', async ({ after, kind }) => {
    const result = await acts('<div role="button" data-testid="t" aria-label="Daily limit ..."></div>', { while: rename(after) });

    expect(result.kind).toBe(kind);
  });

  it('on a select whose options load late, still picks', async () => {
    const addOption = (): void => document.querySelector('select')?.append(new Option('Late', 'late'));

    const result = await acts('<select data-testid="t" id="s"><option value="a">A</option><option value="b">B</option></select>', { step: selectStep, while: addOption });

    expect(result.kind).toBe(Ready);
  });
});

describe('I: an act that is already running', () => {
  it('when the field becomes part of a waiting target, stops typing', async () => {
    const html = '<div id="wrap"><input data-testid="t" id="x"></div>';
    const onSecondLetter = (event: Event): void => {
      if ((event.target as HTMLInputElement).value === 'ab') document.getElementById('wrap')?.setAttribute('data-testid', 'turn');
    };
    document.addEventListener('input', onSecondLetter, { signal: stop.signal });

    const result = await acts(html, { step: typeStep, waiting: ['turn'] });

    expect(result.kind).toBe(Refused);
    expect(document.querySelector('input')?.value).toBe('ab');
  });

  it('when pressing down turns the button into Send, sends no click', async () => {
    document.addEventListener('mousedown', rename('Send order'), { signal: stop.signal });

    const result = await acts('<button data-testid="t">Review order</button>');

    expect(result).toEqual({ kind: Refused, acted: [] });
  });

  it('when pressing down gives the button another name in a tour with new flags, sends no click', async () => {
    document.addEventListener('mousedown', rename('Place order'), { signal: stop.signal });

    const result = await acts('<button data-testid="t">Review order</button>', { strict: true });

    expect(result).toEqual({ kind: Refused, acted: [] });
  });

  it('when the menu option changes right before it is chosen, does not choose it', async () => {
    const html = '<button data-testid="t" id="trigger" aria-haspopup="menu">Actions</button><div role="menuitem" data-testid="t-option-b" id="option">Paid</div>';
    const find = document.querySelector.bind(document);
    jest.spyOn(document, 'querySelector').mockImplementation((selector: string) => {
      const found = find(selector);
      if (selector.includes('-option-') && found !== null) queueMicrotask(() => found.setAttribute('data-testid', 't-option-c'));
      return found;
    });

    const result = await acts(html, { step: selectStep });

    jest.restoreAllMocks();
    expect(result).toEqual({ kind: Missing, acted: ['trigger'] });
  });
});
