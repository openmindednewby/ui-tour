import { menuTriggerOf } from '../dom/menuSelect';
import { itemByText, LIST_ITEM, MENU_ITEM, pollFor } from '../dom/pickText';
import type { TextMatch } from '../dom/pickText';
import { centreOf } from '../dom/pointer';
import { substitute } from '../dom/text';
import { toggleStateOf } from '../dom/toggle';
import { StepOutcomeKind } from '../enums/StepOutcomeKind';
import { ToggleState } from '../enums/ToggleState';
import { refused } from './actRules';
import { guardedAct, pressPoint, pressWithCursor, waitForPage } from './guardedAct';
import type { StepOutcome, StepRunContext } from './runStep';

const MISSING: StepOutcome = { kind: StepOutcomeKind.Missing };

async function pressed(context: StepRunContext, live: Element, control: Element): Promise<StepOutcome> {
  const blocked = await pressWithCursor(context, control, centreOf(control));
  return blocked === null ? { kind: StepOutcomeKind.Ready, node: live, clicked: true } : refused(blocked);
}

async function pickInOpenedMenu(context: StepRunContext, live: Element, trigger: Element, match: TextMatch): Promise<StepOutcome> {
  const blocked = await pressWithCursor(context, trigger, centreOf(trigger));
  if (blocked !== null) return refused(blocked);
  const find = (): Element | null => itemByText(document, MENU_ITEM, match);
  const found = await pollFor(find, context.timing.waitMs, context.isCancelled);
  if (found === null) return MISSING;
  const item = await waitForPage(context, find, centreOf(found));
  return item === null || context.isCancelled() ? MISSING : pressed(context, live, item);
}

async function pickInList(context: StepRunContext, live: Element, match: TextMatch): Promise<StepOutcome> {
  const item = await pollFor(() => itemByText(live, LIST_ITEM, match), context.timing.waitMs, context.isCancelled);
  return item === null || context.isCancelled() ? MISSING : pressed(context, live, item);
}

/** Opens the target menu, or reads the target list, and clicks the item whose trimmed text equals the step value. */
export function pickText(context: StepRunContext, node: Element): Promise<StepOutcome> {
  const match: TextMatch = { text: substitute(context.step.value ?? '', context.vars), ignoreCase: context.step.ignoreCase === true };
  return guardedAct(context, node, {
    prepare: () => context.moveCursor(centreOf(node)),
    act: (live) => {
      const trigger = menuTriggerOf(live);
      return trigger === null ? pickInList(context, live, match) : pickInOpenedMenu(context, live, trigger, match);
    },
  });
}

/** Clicks the target switch or checkbox only when it is not yet in the on/off state the step value names. */
export function toggle(context: StepRunContext, node: Element): Promise<StepOutcome> {
  const wanted = substitute(context.step.value ?? '', context.vars).trim().toLowerCase() === ToggleState.On;
  const state = toggleStateOf(node);
  if (state === null) return Promise.resolve(MISSING);
  if (state === wanted) return Promise.resolve({ kind: StepOutcomeKind.Ready, node, clicked: false });
  const point = centreOf(node);
  return guardedAct(context, node, {
    pressAt: point,
    prepare: () => context.moveCursor(point),
    act: async (live) => {
      const now = toggleStateOf(live);
      if (now === null) return MISSING;
      if (now === wanted) return { kind: StepOutcomeKind.Ready, node: live, clicked: false };
      const blocked = await pressWithCursor(context, live, pressPoint(live, point));
      return blocked === null ? { kind: StepOutcomeKind.Ready, node: live, clicked: true } : refused(blocked);
    },
  });
}
