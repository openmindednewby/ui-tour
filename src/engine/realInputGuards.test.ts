import { readdirSync, readFileSync, statSync } from 'fs';
import { join, relative } from 'path';
import { DEFAULT_TIMING } from '../constants';
import { onCaptionAway } from '../dom/captionAway';
import { cursorArrived, cursorGone } from '../dom/cursorGate';
import { dispatchClick, typeValue } from '../dom/pointer';
import { pressKey } from '../dom/pressKey';
import { PressKey } from '../enums/PressKey';
import { StepAction } from '../enums/StepAction';
import { StepOutcomeKind } from '../enums/StepOutcomeKind';
import { TourMode } from '../enums/TourMode';
import { WritePolicy } from '../enums/WritePolicy';
import type { TourStep } from '../types';
import { runStep } from './runStep';
import type { StepRunContext } from './runStep';

const SRC = join(__dirname, '..');
const VALUE_SET = [/\.value\s*=[^=]/, /setter\.call/, /new Event\('(change|input)'/, /\.checked\s*=[^=]/];
const UPLOAD_EXCEPTION = 'dom/upload.ts';
const TYPE_EXCEPTION = 'dom/typeKeys.ts';
const INPUT_SENDERS = ['dom/pointer.ts', TYPE_EXCEPTION, 'dom/pressKey.ts', 'dom/leftControl.ts', UPLOAD_EXCEPTION];

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === '__tests__' ? [] : sourceFiles(path);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [relative(SRC, path).split(String.fromCharCode(92)).join('/')] : [];
  });
}

function filesMatching(pattern: RegExp): string[] {
  return sourceFiles(SRC).filter((file) => pattern.test(readFileSync(join(SRC, file), 'utf8')));
}

const clickStep: TourStep = { target: 't', text: 'Press', action: StepAction.Click };

function contextFor(over: Partial<StepRunContext> = {}): StepRunContext {
  return {
    step: clickStep,
    mode: TourMode.Auto,
    vars: {},
    timing: { ...DEFAULT_TIMING, waitMs: 60, cursorMs: 0, typeMs: 0 },
    writePolicy: WritePolicy.TestTenantActions,
    fetchFile: jest.fn(),
    navigate: jest.fn(),
    getPathname: () => '/',
    isCancelled: () => false,
    moveCursor: () => Promise.resolve(),
    ...over,
  };
}

function clicksOn(id: string): string[] {
  const heard: string[] = [];
  document.getElementById(id)?.addEventListener('click', () => heard.push('click'));
  return heard;
}

describe('real input only', () => {
  beforeEach(() => {
    cursorGone();
    document.body.innerHTML = '<button id="go" data-testid="t" aria-label="Go">Go</button><input id="note" aria-label="Note" />';
  });

  afterEach(() => {
    Reflect.deleteProperty(document, 'elementFromPoint');
  });

  it('no source file sets a value or fires a made-up change, save the file upload and the key-by-key typing the page must hear', () => {
    const found = VALUE_SET.flatMap((pattern) => filesMatching(pattern)).filter((file) => file !== UPLOAD_EXCEPTION && file !== TYPE_EXCEPTION);

    expect(found).toEqual([]);
  });

  it('only the click, type and key senders dispatch events to the page', () => {
    const found = filesMatching(/dispatchEvent\(/).filter((file) => !INPUT_SENDERS.includes(file));

    expect(found).toEqual([]);
  });

  it('dispatchClick before the cursor arrives, sends no click', () => {
    const heard = clicksOn('go');

    const sent = dispatchClick(document.getElementById('go') as Element, { x: 20, y: 20 });

    expect({ sent, heard }).toEqual({ sent: false, heard: [] });
  });

  it('typeValue before the cursor arrives, leaves the field as it was', async () => {
    const note = document.getElementById('note') as HTMLInputElement;

    const typed = await typeValue(note, 'abc', 0, () => true);

    expect({ typed, value: note.value }).toEqual({ typed: false, value: '' });
  });

  it('typeValue with the cursor on the field, types each letter as a browser insert', async () => {
    const note = document.getElementById('note') as HTMLInputElement;
    const kinds: string[] = [];
    note.addEventListener('input', (event) => kinds.push((event as InputEvent).inputType));
    cursorArrived({ x: 20, y: 20 });

    const typed = await typeValue(note, 'ab', 0, () => true);

    expect({ typed, value: note.value, kinds }).toEqual({ typed: true, value: 'ab', kinds: ['insertText', 'insertText'] });
  });

  it('pressKey before the cursor arrives, sends no key', () => {
    const keys: string[] = [];
    document.addEventListener('keydown', (event) => keys.push(event.key), { once: true });

    const sent = pressKey(document.getElementById('go') as Element, PressKey.Enter);

    expect({ sent, keys }).toEqual({ sent: false, keys: [] });
  });

  it.each([
    { moves: false, expected: { kind: StepOutcomeKind.Refused, asked: 1, heard: [] } },
    { moves: true, expected: { kind: StepOutcomeKind.Ready, asked: 1, heard: ['click'] } },
  ])('runStep with the caption over the target (moves off when asked: $moves), never clicks through the caption', async ({ moves, expected }) => {
    document.body.insertAdjacentHTML('beforeend', '<div data-tour-overlay=""><div id="cap" data-testid="tour-caption">Step 1</div></div>');
    let covered = true;
    let asked = 0;
    const stop = onCaptionAway(() => {
      asked += 1;
      covered = !moves;
    });
    document.elementFromPoint = () => document.getElementById(covered ? 'cap' : 'go');
    const heard = clicksOn('go');

    const outcome = await runStep(contextFor());
    stop();

    expect({ kind: outcome.kind, asked, heard }).toEqual(expected);
  });
});
