import { keyReceiver, pressKey, pressKeyOf } from '../dom/pressKey';
import { StepOutcomeKind } from '../enums/StepOutcomeKind';
import { guardedAct } from './guardedAct';
import type { StepOutcome, StepRunContext } from './runStep';

/** Sends the step's key to the focused element inside the target, else to the target. */
export function press(context: StepRunContext, node: Element): Promise<StepOutcome> {
  const key = pressKeyOf(context.step.value);
  if (key === null) return Promise.resolve({ kind: StepOutcomeKind.Missing });
  return guardedAct(context, node, {
    prepare: () => Promise.resolve(),
    act: (live) => {
      context.onActed?.();
      pressKey(keyReceiver(live), key);
      return { kind: StepOutcomeKind.Ready, node: live, clicked: true };
    },
  });
}
