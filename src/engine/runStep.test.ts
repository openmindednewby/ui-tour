import { DEFAULT_TIMING } from '../constants';
import { StepAction } from '../enums/StepAction';
import { StepOutcomeKind } from '../enums/StepOutcomeKind';
import { TargetRole } from '../enums/TargetRole';
import { TourMode } from '../enums/TourMode';
import { WritePolicy } from '../enums/WritePolicy';
import type { TourStep } from '../types';
import { runStep } from './runStep';
import type { StepRunContext } from './runStep';

const contextFor = (step: TourStep, over: Partial<StepRunContext> = {}): StepRunContext => ({
  step,
  mode: TourMode.Show,
  vars: {},
  timing: { ...DEFAULT_TIMING, waitMs: 60, cursorMs: 0, typeMs: 0 },
  writePolicy: WritePolicy.None,
  fetchFile: jest.fn(),
  navigate: jest.fn(),
  getPathname: () => '/',
  isCancelled: () => false,
  moveCursor: jest.fn().mockResolvedValue(undefined),
  ...over,
});

const saveStep: TourStep = { target: { role: TargetRole.Button, name: 'Save' }, text: 'Save', action: StepAction.Click };

describe('runStep', () => {
  let onClick: jest.Mock;
  beforeEach(() => {
    onClick = jest.fn();
    document.body.innerHTML = '<button>Save</button>';
    document.querySelector('button')?.addEventListener('click', onClick);
  });

  it('in show mode on a Save button, refuses the click and reports it', async () => {
    const context = contextFor(saveStep);

    const outcome = await runStep(context);

    expect({ kind: outcome.kind, clicks: onClick.mock.calls.length }).toEqual({ kind: StepOutcomeKind.Refused, clicks: 0 });
  });

  it('in auto mode with allowSave on a Save button, clicks it', async () => {
    const context = contextFor(saveStep, { mode: TourMode.Auto, writePolicy: WritePolicy.PlainSave });

    const outcome = await runStep(context);

    expect({ kind: outcome.kind, clicks: onClick.mock.calls.length }).toEqual({ kind: StepOutcomeKind.Ready, clicks: 1 });
  });

  it('in guide mode on a click step, never clicks for the user', async () => {
    const context = contextFor(saveStep, { mode: TourMode.Guide, writePolicy: WritePolicy.PlainSave });

    const outcome = await runStep(context);

    expect({ kind: outcome.kind, clicks: onClick.mock.calls.length }).toEqual({ kind: StepOutcomeKind.Ready, clicks: 0 });
  });

  it('with a target that appears within the wait, returns ready', async () => {
    setTimeout(() => document.body.insertAdjacentHTML('beforeend', '<div data-testid="late">Late</div>'), 20);
    const context = contextFor({ target: 'late', text: 'Late', action: StepAction.None });

    const outcome = await runStep(context);

    expect(outcome.kind).toBe(StepOutcomeKind.Ready);
  });

  it('with a required target that never appears, returns missing after the wait', async () => {
    const context = contextFor({ target: 'never', text: 'Never', action: StepAction.None });

    const outcome = await runStep(context);

    expect(outcome.kind).toBe(StepOutcomeKind.Missing);
  });

  it('with an optional target that never appears, returns skip', async () => {
    const context = contextFor({ target: 'never', text: 'Never', action: StepAction.None, optional: true });

    const outcome = await runStep(context);

    expect(outcome.kind).toBe(StepOutcomeKind.Skip);
  });

  it('with a route other than the current path, navigates through the app router', async () => {
    const navigate = jest.fn();
    const context = contextFor({ route: '/payees', target: 'never', text: 'x', action: StepAction.None, optional: true }, { navigate });

    await runStep(context);

    expect(navigate.mock.calls).toEqual([['/payees']]);
  });

  it('with the default timing, waits 8 seconds for a missing target', () => {
    const timing = DEFAULT_TIMING;

    const waitMs = timing.waitMs;

    expect(waitMs).toBe(8000);
  });
});

const publishStep: TourStep = { target: { role: TargetRole.Button, name: 'Publish' }, text: 'Publish', action: StepAction.Click };

describe('runStep write policy', () => {
  let onClick: jest.Mock;
  beforeEach(() => {
    onClick = jest.fn();
    document.body.innerHTML = '<button>Publish</button>';
    document.querySelector('button')?.addEventListener('click', onClick);
  });

  it('in auto mode with recipe writes on a Publish button, clicks it', async () => {
    const context = contextFor(publishStep, { mode: TourMode.Auto, writePolicy: WritePolicy.RecipeWrites });

    const outcome = await runStep(context);

    expect({ kind: outcome.kind, clicks: onClick.mock.calls.length }).toEqual({ kind: StepOutcomeKind.Ready, clicks: 1 });
  });

  it('in auto mode with plain save on a Publish button, refuses the click', async () => {
    const context = contextFor(publishStep, { mode: TourMode.Auto, writePolicy: WritePolicy.PlainSave });

    const outcome = await runStep(context);

    expect({ kind: outcome.kind, clicks: onClick.mock.calls.length }).toEqual({ kind: StepOutcomeKind.Refused, clicks: 0 });
  });
});

const uploadStep: TourStep = { target: 'logo-upload', text: 'Logo', action: StepAction.Upload, value: '{mediaBase}/logo.png' };
const okFetch = (): jest.Mock => jest.fn().mockResolvedValue({ ok: true, blob: () => Promise.resolve(new Blob(['png'], { type: 'image/png' })) });

describe('runStep upload', () => {
  let onChange: jest.Mock;
  beforeEach(() => {
    onChange = jest.fn();
    document.body.innerHTML = '<div data-testid="logo-upload"><button>Upload</button><input type="file" style="display:none"></div>';
    document.querySelector('input')?.addEventListener('change', onChange);
  });

  it('in auto mode, fetches the url with vars filled and lands the file in the input', async () => {
    const fetchFile = okFetch();
    const context = contextFor(uploadStep, { mode: TourMode.Auto, vars: { mediaBase: 'https://cdn.example.test' }, fetchFile });

    const outcome = await runStep(context);

    const input = document.querySelector('input') as HTMLInputElement;
    expect({ kind: outcome.kind, url: fetchFile.mock.calls[0]?.[0], file: input.files?.[0]?.name, changes: onChange.mock.calls.length }).toEqual({
      kind: StepOutcomeKind.Ready,
      url: 'https://cdn.example.test/logo.png',
      file: 'logo.png',
      changes: 1,
    });
  });

  it('in guide mode, leaves the upload to the user', async () => {
    const fetchFile = okFetch();
    const context = contextFor(uploadStep, { mode: TourMode.Guide, fetchFile });

    const outcome = await runStep(context);

    expect({ kind: outcome.kind, fetches: fetchFile.mock.calls.length }).toEqual({ kind: StepOutcomeKind.Ready, fetches: 0 });
  });

  it('with a fetch that fails, returns missing', async () => {
    const fetchFile = jest.fn().mockResolvedValue({ ok: false, blob: () => Promise.resolve(new Blob([])) });
    const context = contextFor(uploadStep, { mode: TourMode.Auto, fetchFile });

    const outcome = await runStep(context);

    expect(outcome.kind).toBe(StepOutcomeKind.Missing);
  });

  it('with a target that holds no file input, returns missing', async () => {
    document.body.innerHTML = '<div data-testid="logo-upload"><button>Upload</button></div>';
    const context = contextFor(uploadStep, { mode: TourMode.Auto, fetchFile: okFetch() });

    const outcome = await runStep(context);

    expect(outcome.kind).toBe(StepOutcomeKind.Missing);
  });
});
