import { DEFAULT_TIMING } from '../constants';
import { StepAction } from '../enums/StepAction';
import { StepOutcomeKind } from '../enums/StepOutcomeKind';
import { TourMode } from '../enums/TourMode';
import { WritePolicy } from '../enums/WritePolicy';
import type { TourStep } from '../types';
import { runStep } from './runStep';
import type { StepRunContext } from './runStep';

const APPEAR_MS = 20;
const RERENDER_MS = 260;
const CURSOR_MS = 150;

const contextFor = (step: TourStep): StepRunContext => ({
  step,
  mode: TourMode.Auto,
  vars: {},
  timing: { ...DEFAULT_TIMING, waitMs: 400, cursorMs: CURSOR_MS, typeMs: 0 },
  writePolicy: WritePolicy.PlainSave,
  fetchFile: jest.fn(),
  navigate: jest.fn(),
  getPathname: () => '/',
  isCancelled: () => false,
  moveCursor: () => new Promise((resolve) => setTimeout(resolve, CURSOR_MS)),
});

const ROW = '<button data-testid="case-file">report.pdf</button>';

function renderList(): void {
  const list = document.getElementById('list');
  if (list !== null) list.innerHTML = ROW;
}

function scheduleLateRowThatRerenders(): void {
  setTimeout(renderList, APPEAR_MS);
  setTimeout(renderList, RERENDER_MS);
}

describe('runStep after an upload', () => {
  let toast: Element | null;
  beforeEach(() => {
    document.body.innerHTML = '<div id="list"></div><div role="status" data-testid="toast">Uploaded</div>';
    toast = document.querySelector('[data-testid="toast"]');
    document.elementFromPoint = () => toast;
  });

  it('with a late click target whose list re-renders under a toast, clicks the live row', async () => {
    const clicks: boolean[] = [];
    document.addEventListener('click', (event) => clicks.push((event.target as Element).isConnected));
    scheduleLateRowThatRerenders();

    const outcome = await runStep(contextFor({ target: 'case-file', text: 'File', action: StepAction.Click, optional: true }));

    expect({ kind: outcome.kind, clicks }).toEqual({ kind: StepOutcomeKind.Ready, clicks: [true] });
  });

});
