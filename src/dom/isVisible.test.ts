import { isVisible } from './findTarget';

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
