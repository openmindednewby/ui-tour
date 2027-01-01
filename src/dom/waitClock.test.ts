import { chooseMenuOption } from './menuSelect';
import { waitForTarget } from './waitForTarget';

const WAIT_MS = 1000;
const SHORT_WAIT_MS = 120;
const APPEAR_MS = 300;
const JUMP_AFTER_MS = 50;
const JUMP_MS = 3580;

const never = (): boolean => false;
let timers: ReturnType<typeof setTimeout>[] = [];

function jumpWallClock(): void {
  const realNow = Date.now.bind(Date);
  let offset = 0;
  jest.spyOn(Date, 'now').mockImplementation(() => realNow() + offset);
  timers.push(setTimeout(() => { offset = JUMP_MS; }, JUMP_AFTER_MS));
}

function appendLater(html: string): void {
  timers.push(setTimeout(() => document.body.insertAdjacentHTML('beforeend', html), APPEAR_MS));
}

beforeEach(() => {
  const box = { x: 10, y: 10, left: 10, top: 10, width: 20, height: 20, right: 30, bottom: 30, toJSON: () => ({}) };
  jest.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(box as DOMRect);
  document.body.innerHTML = '';
});

afterEach(() => {
  timers.forEach(clearTimeout);
  timers = [];
  jest.restoreAllMocks();
});

describe('waitForTarget', () => {
  it('with a wall clock that jumps forward before the target appears, returns the target', async () => {
    jumpWallClock();
    appendLater('<div data-testid="late">late</div>');

    const found = await waitForTarget('late', {}, WAIT_MS, never);

    expect(found?.getAttribute('data-testid')).toBe('late');
  });

  it('with a target that never appears, returns null once the wait has passed', async () => {
    const started = performance.now();

    const found = await waitForTarget('late', {}, SHORT_WAIT_MS, never);

    expect([found, performance.now() - started >= SHORT_WAIT_MS]).toEqual([null, true]);
  });
});

describe('chooseMenuOption', () => {
  it('with a wall clock that jumps forward before the option appears, presses the option', async () => {
    document.body.innerHTML = '<button id="trigger" aria-haspopup="listbox">Status</button>';
    jumpWallClock();
    appendLater('<div role="option">Open</div>');

    const chosen = await chooseMenuOption(document.getElementById('trigger') as Element, { wanted: 'Open', waitMs: WAIT_MS, isCancelled: never, press: () => Promise.resolve(true) });

    expect(chosen).toBe(true);
  });

  it('with an option that never appears, returns false once the wait has passed', async () => {
    document.body.innerHTML = '<button id="trigger" aria-haspopup="listbox">Status</button>';

    const chosen = await chooseMenuOption(document.getElementById('trigger') as Element, { wanted: 'Open', waitMs: SHORT_WAIT_MS, isCancelled: never, press: () => Promise.resolve(true) });

    expect(chosen).toBe(false);
  });
});
