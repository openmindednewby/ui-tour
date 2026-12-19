import { findTarget, isReachable } from './findTarget';

type Rect = { left: number; top: number; width: number; height: number };

const BOX: Rect = { left: 10, top: 10, width: 20, height: 20 };
const PANE: Rect = { left: 0, top: 0, width: 100, height: 100 };
const BELOW_PANE: Rect = { left: 10, top: 300, width: 20, height: 20 };
const COLLAPSED: Rect = { left: 10, top: 10, width: 0, height: 20 };

function domRect(rect: Rect): DOMRect {
  const { left, top, width, height } = rect;
  return { x: left, y: top, left, top, width, height, right: left + width, bottom: top + height, toJSON: () => ({}) } as DOMRect;
}

function measureBy(rects: Record<string, Rect | undefined>): void {
  jest.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function measure(this: Element) {
    return domRect(rects[this.id] ?? BOX);
  });
}

function sizePane(pane: HTMLElement, scrollHeight: number): void {
  Object.defineProperty(pane, 'clientHeight', { configurable: true, value: PANE.height });
  Object.defineProperty(pane, 'clientWidth', { configurable: true, value: PANE.width });
  Object.defineProperty(pane, 'scrollHeight', { configurable: true, value: scrollHeight });
  Object.defineProperty(pane, 'scrollWidth', { configurable: true, value: PANE.width });
}

function mountClipped(scrollHeight: number): { entry: HTMLElement; scroll: jest.Mock } {
  document.body.innerHTML = '<div id="pane" style="overflow:hidden"><div id="entry" data-testid="entry-fit">fit</div></div>';
  const entry = document.getElementById('entry') as HTMLElement;
  sizePane(document.getElementById('pane') as HTMLElement, scrollHeight);
  const rects: Record<string, Rect | undefined> = { pane: PANE, entry: BELOW_PANE };
  const scroll = jest.fn(() => {
    rects.entry = BOX;
  });
  entry.scrollIntoView = scroll;
  measureBy(rects);
  return { entry, scroll };
}

describe('isReachable', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('with a collapsed flex child whose content still shows, returns true', () => {
    document.body.innerHTML = '<div id="entry"><span id="content">fit</span></div>';
    measureBy({ entry: COLLAPSED, content: BOX });

    const reachable = isReachable(document.getElementById('entry') as Element);

    expect(reachable).toBe(true);
  });

  it('with a collapsed node whose content is collapsed too, returns false', () => {
    document.body.innerHTML = '<div id="entry"><span id="content">fit</span></div>';
    measureBy({ entry: COLLAPSED, content: COLLAPSED });

    const reachable = isReachable(document.getElementById('entry') as Element);

    expect(reachable).toBe(false);
  });

  it.each([
    ['a closed inner overflow hidden box', '<div id="inner" style="overflow:hidden"><span id="content">fit</span></div>'],
    ['an inner visibility hidden box', '<div id="inner" style="visibility:hidden"><span id="content">fit</span></div>'],
    ['an inner transparent box', '<div id="inner" style="opacity:0"><span id="content">fit</span></div>'],
  ])('with a collapsed node whose content sits in %s, returns false', (_name, inner) => {
    document.body.innerHTML = `<div id="entry">${inner}</div>`;
    measureBy({ entry: COLLAPSED, inner: COLLAPSED, content: BOX });

    const reachable = isReachable(document.getElementById('entry') as Element);

    expect(reachable).toBe(false);
  });

  it('with a target clipped inside the viewport by an overflow hidden pane that scrolls, scrolls it into view and returns true', () => {
    const { entry, scroll } = mountClipped(PANE.height * 4);

    const reachable = isReachable(entry);

    expect([reachable, scroll.mock.calls]).toEqual([true, [[{ block: 'center' }]]]);
  });

  it('with a target clipped inside the viewport by an overflow hidden pane that cannot scroll, returns false without scrolling', () => {
    const { entry, scroll } = mountClipped(PANE.height);

    const reachable = isReachable(entry);

    expect([reachable, scroll.mock.calls.length]).toEqual([false, 0]);
  });
});

describe('findTarget', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('with a testID target clipped by a scrollable overflow hidden pane, returns the target', () => {
    const { entry } = mountClipped(PANE.height * 4);

    const found = findTarget('entry-fit');

    expect(found).toBe(entry);
  });
});
