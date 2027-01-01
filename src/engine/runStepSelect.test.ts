import { DEFAULT_TIMING } from '../constants';
import { StepAction } from '../enums/StepAction';
import { StepOutcomeKind } from '../enums/StepOutcomeKind';
import { TourMode } from '../enums/TourMode';
import { WritePolicy } from '../enums/WritePolicy';
import type { TourStep } from '../types';
import { runStep } from './runStep';
import type { StepRunContext } from './runStep';

const roleStep: TourStep = { target: 'role', text: 'Role', action: StepAction.Select, value: 'auditor' };

const contextFor = (over: Partial<StepRunContext> = {}): StepRunContext => ({
  step: roleStep,
  mode: TourMode.Auto,
  vars: {},
  timing: { ...DEFAULT_TIMING, waitMs: 60, cursorMs: 0, typeMs: 0 },
  writePolicy: WritePolicy.TestTenantActions,
  fetchFile: jest.fn(),
  navigate: jest.fn(),
  getPathname: () => '/',
  isCancelled: () => false,
  moveCursor: jest.fn().mockResolvedValue(undefined),
  ...over,
});

describe('runStep on a select step', () => {
  let select: HTMLSelectElement;
  beforeEach(() => {
    document.body.innerHTML = '<div data-testid="role" aria-label="Role"><select><option value="admin">Admin</option><option value="auditor">Auditor</option></select></div>';
    select = document.querySelector('select') as HTMLSelectElement;
  });

  it('in auto mode with a write policy, refuses the native select it cannot pick by a click and leaves the value', async () => {
    const context = contextFor();

    const outcome = await runStep(context);

    expect({ kind: outcome.kind, value: select.value }).toEqual({ kind: StepOutcomeKind.Refused, value: 'admin' });
  });

  it('without a write policy, refuses and leaves the value', async () => {
    const context = contextFor({ writePolicy: WritePolicy.None });

    const outcome = await runStep(context);

    expect({ kind: outcome.kind, value: select.value }).toEqual({ kind: StepOutcomeKind.Refused, value: 'admin' });
  });

  it('in guide mode, leaves the pick to the user', async () => {
    const context = contextFor({ mode: TourMode.Guide });

    const outcome = await runStep(context);

    expect({ kind: outcome.kind, value: select.value }).toEqual({ kind: StepOutcomeKind.Ready, value: 'admin' });
  });

  it('with an option the select does not have, reports the target missing', async () => {
    const context = contextFor({ step: { ...roleStep, value: 'owner' } });

    const outcome = await runStep(context);

    expect(outcome.kind).toBe(StepOutcomeKind.Missing);
  });
});
