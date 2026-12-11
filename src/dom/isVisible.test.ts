import { isReachable, isVisible } from './findTarget';

const BOX = { x: 10, y: 10, left: 10, top: 10, width: 20, height: 20, right: 30, bottom: 30 };
const FLAT = { ...BOX, height: 0, bottom: 10 };
const ABOVE = { x: 10, y: -100, left: 10, top: -100, width: 20, height: 20, right: 30, bottom: -80 };

function rectOf(node: Element): DOMRect {
  const kind = node.getAttribute('data-rect');
  const rect = kind === 'flat' ? FLAT : kind === 'above' ? ABOVE : BOX;
  return { ...rect, toJSON: () => ({}) } as DOMRect;
}

describe('isVisible', () => {
  beforeEach(() => {
    jest.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function measure(this: Element) {
      return rectOf(this);
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('with a target inside a zero-height overflow hidden parent, returns false', () => {
    document.body.innerHTML = '<div data-rect="flat" style="overflow:hidden"><input id="field" /></div>';

    const visible = isVisible(document.getElementById('field') as Element);

    expect(visible).toBe(false);
  });

  it('with a target inside an overflow clip parent that does not intersect it, returns false', () => {
    document.body.innerHTML = '<div data-rect="above" style="overflow:clip"><input id="field" /></div>';

    const visible = isVisible(document.getElementById('field') as Element);

    expect(visible).toBe(false);
  });

  it('with a zero-height parent that does not clip, returns true', () => {
    document.body.innerHTML = '<div data-rect="flat"><input id="field" /></div>';

    const visible = isVisible(document.getElementById('field') as Element);

    expect(visible).toBe(true);
  });

  it('with an overflow hidden parent that contains the target, returns true', () => {
    document.body.innerHTML = '<div style="overflow:hidden"><input id="field" /></div>';

    const visible = isVisible(document.getElementById('field') as Element);

    expect(visible).toBe(true);
  });
});

describe('isReachable', () => {
  const BELOW_FOLD = { x: 10, y: 900, left: 10, top: 900, width: 20, height: 20, right: 30, bottom: 920 };
  const VIEWPORT = { x: 0, y: 0, left: 0, top: 0, width: 1280, height: 800, right: 1280, bottom: 800 };

  afterEach(() => {
    jest.restoreAllMocks();
  });

  function mountBelowFold(scrolls: boolean): { field: HTMLElement; scroll: jest.Mock } {
    document.body.innerHTML = '<div id="shell" style="overflow:hidden"><input id="field" /></div>';
    const field = document.getElementById('field') as HTMLElement;
    let scrolled = false;
    const scroll = jest.fn(() => {
      scrolled = scrolls;
    });
    field.scrollIntoView = scroll;
    jest.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function measure(this: Element) {
      const rect = this.id === 'shell' ? VIEWPORT : scrolled ? BOX : BELOW_FOLD;
      return { ...rect, toJSON: () => ({}) } as DOMRect;
    });
    return { field, scroll };
  }

  it('with a target below the fold of a clipping shell, scrolls it to the centre and returns true', () => {
    const { field, scroll } = mountBelowFold(true);

    const reachable = isReachable(field);

    expect([reachable, scroll.mock.calls]).toEqual([true, [[{ block: 'center' }]]]);
  });

  it('with a target still clipped after scrolling, returns false', () => {
    const { field } = mountBelowFold(false);

    const reachable = isReachable(field);

    expect(reachable).toBe(false);
  });

  it('with a target inside the viewport cut to nothing by a collapsed parent, returns false without scrolling', () => {
    document.body.innerHTML = '<div data-rect="flat" style="overflow:hidden"><input id="field" /></div>';
    const field = document.getElementById('field') as HTMLElement;
    const scroll = jest.fn();
    field.scrollIntoView = scroll;
    jest.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function measure(this: Element) {
      return rectOf(this);
    });

    const reachable = isReachable(field);

    expect([reachable, scroll.mock.calls.length]).toEqual([false, 0]);
  });
});
