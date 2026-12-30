import { acts } from '../__tests__/actHarness';
import { StepAction } from '../enums/StepAction';
import { StepOutcomeKind } from '../enums/StepOutcomeKind';
import { WritePolicy } from '../enums/WritePolicy';
import type { TourStep } from '../types';

const pickStep = (value: string, over: Partial<TourStep> = {}): TourStep => ({ target: 't', text: 'Pick', action: StepAction.PickText, value, ...over });
const LIST = '<ul data-testid="t" aria-label="Views"><li id="a">Open orders</li><li id="b"> Closed   orders </li></ul>';
const DELETE_LIST = '<ul data-testid="t" aria-label="Actions"><li id="a">Rename</li><li id="b">Delete</li></ul>';
const MENU = '<button id="trg" data-testid="t" aria-haspopup="menu" onclick="document.getElementById(\'portal\').innerHTML=\'<div role=&quot;menuitem&quot; id=&quot;o1&quot;>Export CSV</div><div role=&quot;menuitem&quot; id=&quot;o2&quot;>Export PDF</div>\'">Export</button><div id="portal"></div>';

describe('runStep on a pickText step', () => {
  it('with a list item showing the text after trimming, clicks that item', async () => {
    const step = pickStep('Closed orders');

    const result = await acts(LIST, { step, policy: WritePolicy.PlainSave });

    expect(result).toEqual({ kind: StepOutcomeKind.Ready, acted: ['b'] });
  });

  it('with other letter case and ignoreCase, clicks that item', async () => {
    const step = pickStep('closed ORDERS', { ignoreCase: true });

    const result = await acts(LIST, { step, policy: WritePolicy.PlainSave });

    expect(result).toEqual({ kind: StepOutcomeKind.Ready, acted: ['b'] });
  });

  it('with other letter case and no ignoreCase, reports the step missing and clicks nothing', async () => {
    const step = pickStep('closed orders');

    const result = await acts(LIST, { step, policy: WritePolicy.PlainSave });

    expect(result).toEqual({ kind: StepOutcomeKind.Missing, acted: [] });
  });

  it('with a menu trigger, opens the menu and clicks the item showing the text', async () => {
    const step = pickStep('Export PDF');

    const result = await acts(MENU, { step, policy: WritePolicy.PlainSave });

    expect(result).toEqual({ kind: StepOutcomeKind.Ready, acted: ['trg', 'o2'] });
  });

  it('without a write policy or readSafe, refuses and clicks nothing', async () => {
    const step = pickStep('Closed orders');

    const result = await acts(LIST, { step, policy: WritePolicy.None });

    expect(result).toEqual({ kind: StepOutcomeKind.Refused, acted: [] });
  });

  it('with readSafe and no write policy, clicks that item', async () => {
    const step = pickStep('Closed orders', { readSafe: true });

    const result = await acts(LIST, { step, policy: WritePolicy.None });

    expect(result).toEqual({ kind: StepOutcomeKind.Ready, acted: ['b'] });
  });

  it('with an item that is a forbidden write under plain save, refuses and clicks nothing', async () => {
    const step = pickStep('Delete');

    const result = await acts(DELETE_LIST, { step, policy: WritePolicy.PlainSave });

    expect(result).toEqual({ kind: StepOutcomeKind.Refused, acted: [] });
  });
});
