import { DEFAULT_TIMING } from '../constants';
import { StepAction } from '../enums/StepAction';
import { StepOutcomeKind } from '../enums/StepOutcomeKind';
import { TourMode } from '../enums/TourMode';
import { WritePolicy } from '../enums/WritePolicy';
import type { TourStep } from '../types';
import { runStep } from './runStep';
import type { StepRunContext } from './runStep';

const CENTRE = 20;
const clickStep: TourStep = { target: 'target', text: 'Press', action: StepAction.Click };
const selectStep: TourStep = { target: 'target', text: 'Pick', action: StepAction.Select, value: 'x', readSafe: true };

function contextFor(step: TourStep): StepRunContext {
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
    moveCursor: jest.fn().mockResolvedValue(undefined),
  };
}

function idOf(node: EventTarget | null): string {
  return node instanceof Element ? node.id : '';
}

function mount(html: string): string[] {
  document.body.innerHTML = html;
  const clicked: string[] = [];
  document.body.querySelectorAll('[id]').forEach((node) => node.addEventListener('click', (event) => {
    if (event.target === node) clicked.push(idOf(node));
  }));
  return clicked;
}

function hitEverywhere(id: string): void {
  document.elementFromPoint = () => document.getElementById(id);
}

function hitOnlyInCentre(id: string, elsewhere: string): void {
  document.elementFromPoint = (x, y) => document.getElementById(x === CENTRE && y === CENTRE ? id : elsewhere);
}

const CARD = '<div data-testid="target" id="card" aria-label="Order card">Order <button id="send"><span id="icon">Send</span></button></div>';

describe('runStep on a target with another control at the click point', () => {
  afterEach(() => {
    Reflect.deleteProperty(document, 'elementFromPoint');
    Reflect.deleteProperty(document, 'elementsFromPoint');
  });

  it('with a Send button in the centre, presses a free spot of the target instead', async () => {
    const clicked = mount(CARD);
    hitOnlyInCentre('icon', 'card');

    const outcome = await runStep(contextFor(clickStep));

    expect({ kind: outcome.kind, clicked }).toEqual({ kind: StepOutcomeKind.Ready, clicked: ['card'] });
  });

  it('with a Send button over the whole target, refuses', async () => {
    const clicked = mount(CARD);
    hitEverywhere('icon');

    const outcome = await runStep(contextFor(clickStep));

    expect(outcome).toMatchObject({ kind: StepOutcomeKind.Refused, name: 'Send' });
    expect(clicked).toEqual([]);
  });

  it('with a Send button in the centre and something else on top of the rest, refuses', async () => {
    const clicked = mount(`${CARD}<div id="toast">Saved</div>`);
    hitOnlyInCentre('icon', 'toast');

    const outcome = await runStep(contextFor(clickStep));

    expect(outcome).toMatchObject({ kind: StepOutcomeKind.Refused, name: 'Send' });
    expect(clicked).toEqual([]);
  });

  it('with the tour caption on top of a Send button, looks under the caption and refuses', async () => {
    const clicked = mount(`${CARD}<div data-tour-overlay=""><div id="caption">Step 1</div></div>`);
    hitEverywhere('caption');
    document.elementsFromPoint = () => ['caption', 'icon', 'send', 'card'].flatMap((id) => document.getElementById(id) ?? []);

    const outcome = await runStep(contextFor(clickStep));

    expect(outcome).toMatchObject({ kind: StepOutcomeKind.Refused, name: 'Send' });
    expect(clicked).toEqual([]);
  });

  it('with a submit input over the whole target, refuses by its value', async () => {
    const clicked = mount('<div data-testid="target" id="card" aria-label="Order card"><input type="submit" id="send" value="Send"></div>');
    hitEverywhere('send');

    const outcome = await runStep(contextFor(clickStep));

    expect(outcome).toMatchObject({ kind: StepOutcomeKind.Refused, name: 'Send' });
    expect(clicked).toEqual([]);
  });

  it('with a harmless button inside, presses where the cursor points', async () => {
    const clicked = mount('<div data-testid="target" id="card"><button id="open">Open</button></div>');
    hitEverywhere('open');

    const outcome = await runStep(contextFor(clickStep));

    expect({ kind: outcome.kind, clicked }).toEqual({ kind: StepOutcomeKind.Ready, clicked: ['open'] });
  });

  it('with a checkbox and a Save button, never presses Save', async () => {
    const clicked = mount('<div data-testid="target" id="row" aria-label="Notify"><input type="checkbox" id="box"><button id="save">Save</button></div>');
    hitOnlyInCentre('save', 'row');

    const outcome = await runStep(contextFor(clickStep));

    expect({ kind: outcome.kind, clicked }).toEqual({ kind: StepOutcomeKind.Ready, clicked: ['box'] });
  });

  it('with a target inside a Send button, refuses', async () => {
    const clicked = mount('<button id="send" aria-label="Send order"><span data-testid="target" id="text">Order 7</span></button>');
    hitEverywhere('text');

    const outcome = await runStep(contextFor(clickStep));

    expect(outcome).toMatchObject({ kind: StepOutcomeKind.Refused, name: 'Send order' });
    expect(clicked).toEqual([]);
  });

  it('with a menu option found by its test id and labelled Delete all, refuses the option', async () => {
    const clicked = mount('<button data-testid="target" id="trigger" aria-haspopup="menu">Actions</button><div role="menuitem" data-testid="target-option-x" id="option">Delete all</div>');

    const outcome = await runStep(contextFor(selectStep));

    expect(outcome).toMatchObject({ kind: StepOutcomeKind.Refused, name: 'Delete all' });
    expect(clicked).toEqual(['trigger']);
  });

  it('with a browser option found by its value and labelled Delete all, refuses the option', async () => {
    mount('<select data-testid="target" aria-label="Actions"><option value="a">None</option><option value="x">Delete all</option></select>');

    const outcome = await runStep(contextFor(selectStep));

    expect(outcome).toMatchObject({ kind: StepOutcomeKind.Refused, name: 'Delete all' });
    expect(document.querySelector('select')?.value).toBe('a');
  });
});
