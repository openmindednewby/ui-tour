import { DEFAULT_TIMING } from '../constants';
import { StepAction } from '../enums/StepAction';
import { StepOutcomeKind } from '../enums/StepOutcomeKind';
import { TourMode } from '../enums/TourMode';
import { WritePolicy } from '../enums/WritePolicy';
import type { TourStep } from '../types';
import { runStep } from './runStep';
import type { StepRunContext } from './runStep';

const filterStep: TourStep = { target: 'filter', text: 'Filter', action: StepAction.Select, value: 'open', readSafe: true };

const contextFor = (step: TourStep): StepRunContext => ({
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
});

function mountFilter(): HTMLSelectElement {
  document.body.innerHTML =
    '<div data-testid="filter" aria-label="Status"><select><option value="all">All</option><option value="open">Open</option></select></div>';
  return document.querySelector('select') as HTMLSelectElement;
}

function mountButton(name: string): jest.Mock {
  document.body.innerHTML = `<button data-testid="filter" aria-haspopup="menu">${name}</button><div role="menuitem">Delete</div>`;
  const onClick = jest.fn();
  document.body.querySelectorAll('button,[role="menuitem"]').forEach((node) => node.addEventListener('click', onClick));
  return onClick;
}

describe('runStep with readSafe under write policy None', () => {
  it('with a flagged native select, still refuses it as no click can pick it and leaves the value', async () => {
    const select = mountFilter();
    const before = select.value;

    const outcome = await runStep(contextFor(filterStep));

    expect({ kind: outcome.kind, value: select.value }).toEqual({ kind: StepOutcomeKind.Refused, value: before });
  });

  it.each([undefined, false])('with readSafe %s on a select, refuses and leaves the value', async (readSafe) => {
    const select = mountFilter();

    const outcome = await runStep(contextFor({ ...filterStep, readSafe }));

    expect({ kind: outcome.kind, value: select.value }).toEqual({ kind: StepOutcomeKind.Refused, value: 'all' });
  });

  it.each([
    ['a click on Save', 'Save', { ...filterStep, action: StepAction.Click }],
    ['a select whose trigger is Save', 'Save', filterStep],
    ['a select whose option is Delete', 'Actions', { ...filterStep, value: 'Delete' }],
  ])('with a flagged step that is %s, refuses without pressing anything', async (_name, label, step) => {
    const onClick = mountButton(label);

    const outcome = await runStep(contextFor(step));

    expect([outcome.kind, onClick.mock.calls.length]).toEqual([StepOutcomeKind.Refused, 0]);
  });
});
