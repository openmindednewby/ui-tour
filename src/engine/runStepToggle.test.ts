import { acts } from '../__tests__/actHarness';
import { StepAction } from '../enums/StepAction';
import { StepOutcomeKind } from '../enums/StepOutcomeKind';
import { ToggleState } from '../enums/ToggleState';
import { WritePolicy } from '../enums/WritePolicy';
import type { TourStep } from '../types';

const toggleStep = (value: string): TourStep => ({ target: 't', text: 'Turn on', action: StepAction.Toggle, value });
const CHECKBOX_OFF = '<label data-testid="t"><input id="c" type="checkbox"> Email alerts</label>';
const CHECKBOX_ON = '<label data-testid="t"><input id="c" type="checkbox" checked> Email alerts</label>';
const SWITCH_OFF = '<div id="s" data-testid="t" role="switch" aria-checked="false" aria-label="Dark mode" tabindex="0"></div>';
const PUBLISH_SWITCH = '<div id="s" data-testid="t" role="switch" aria-checked="false" aria-label="Publish listing" tabindex="0"></div>';
const NO_STATE = '<div id="s" data-testid="t" role="button" aria-label="Dark mode" tabindex="0"></div>';

function isChecked(): boolean {
  return (document.getElementById('c') as HTMLInputElement).checked;
}

describe('runStep on a toggle step', () => {
  it('with a checkbox already in the wanted state, clicks nothing', async () => {
    const step = toggleStep(ToggleState.On);

    const result = await acts(CHECKBOX_ON, { step, policy: WritePolicy.PlainSave });

    expect({ ...result, checked: isChecked() }).toEqual({ kind: StepOutcomeKind.Ready, acted: [], checked: true });
  });

  it('with a checkbox in the other state, clicks it into the wanted state', async () => {
    const step = toggleStep(ToggleState.On);

    const result = await acts(CHECKBOX_OFF, { step, policy: WritePolicy.PlainSave });

    expect({ kind: result.kind, checked: isChecked() }).toEqual({ kind: StepOutcomeKind.Ready, checked: true });
  });

  it('with a checkbox already off and wanted off, clicks nothing', async () => {
    const step = toggleStep(ToggleState.Off);

    const result = await acts(CHECKBOX_OFF, { step, policy: WritePolicy.PlainSave });

    expect({ ...result, checked: isChecked() }).toEqual({ kind: StepOutcomeKind.Ready, acted: [], checked: false });
  });

  it('with an aria switch in the other state, clicks the switch', async () => {
    const step = toggleStep(ToggleState.On);

    const result = await acts(SWITCH_OFF, { step, policy: WritePolicy.PlainSave });

    expect(result).toEqual({ kind: StepOutcomeKind.Ready, acted: ['s'] });
  });

  it('without a write policy and a click needed, refuses and clicks nothing', async () => {
    const step = toggleStep(ToggleState.On);

    const result = await acts(SWITCH_OFF, { step, policy: WritePolicy.None });

    expect(result).toEqual({ kind: StepOutcomeKind.Refused, acted: [] });
  });

  it('with a switch named as a forbidden write under plain save, refuses', async () => {
    const step = toggleStep(ToggleState.On);

    const result = await acts(PUBLISH_SWITCH, { step, policy: WritePolicy.PlainSave });

    expect(result).toEqual({ kind: StepOutcomeKind.Refused, acted: [] });
  });

  it('with a target that shows no on or off state, reports the step missing', async () => {
    const step = toggleStep(ToggleState.On);

    const result = await acts(NO_STATE, { step, policy: WritePolicy.PlainSave });

    expect(result).toEqual({ kind: StepOutcomeKind.Missing, acted: [] });
  });
});
