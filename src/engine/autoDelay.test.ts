import { StepPhase } from '../enums/StepPhase';
import { autoDelayOf } from './stepEffects';

describe('autoDelayOf', () => {
  it('with a step whose action was just done, advances at once', () => {
    const view = { phase: StepPhase.Ready, rect: null, refusedName: '', acted: true };

    const delay = autoDelayOf(view, 2000);

    expect(delay).toBe(0);
  });

  it('with a step that only shows its target, waits the reading time', () => {
    const view = { phase: StepPhase.Ready, rect: null, refusedName: '' };

    const delay = autoDelayOf(view, 2000);

    expect(delay).toBe(2000);
  });
});
