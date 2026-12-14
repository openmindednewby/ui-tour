import { isReachable } from './findTarget';

const PANE = { x: 0, y: 64, left: 0, top: 64, width: 1280, height: 736, right: 1280, bottom: 800 };
const HEADER = { x: 0, y: 64, left: 0, top: 64, width: 1280, height: 56, right: 1280, bottom: 120 };
const ABOVE_PANE = { x: 10, y: 20, left: 10, top: 20, width: 20, height: 20, right: 30, bottom: 40 };
const CENTRED = { x: 10, y: 400, left: 10, top: 400, width: 20, height: 20, right: 30, bottom: 420 };

function asRect(rect: typeof PANE): DOMRect {
  return { ...rect, toJSON: () => ({}) } as DOMRect;
}

function mountPane(): { pane: HTMLElement; field: HTMLElement } {
  document.body.innerHTML =
    '<div id="pane" style="overflow-x:hidden;overflow-y:auto"><div><div id="header" style="position:sticky"></div><input id="field" /></div></div>';
  return { pane: document.getElementById('pane') as HTMLElement, field: document.getElementById('field') as HTMLElement };
}

function trackScrollTop(pane: HTMLElement, start: number): { value: () => number } {
  let scrollTop = start;
  Object.defineProperty(pane, 'scrollTop', { get: () => scrollTop, set: (next: number) => { scrollTop = next; }, configurable: true });
  return { value: () => scrollTop };
}

describe('isReachable in a scroll pane', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('with a target scrolled above the pane but inside the window, scrolls it into the pane and returns true', () => {
    const { field } = mountPane();
    let scrolled = false;
    field.scrollIntoView = jest.fn(() => {
      scrolled = true;
    });
    jest.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function measure(this: Element) {
      if (this.id === 'field') return asRect(scrolled ? CENTRED : ABOVE_PANE);
      return asRect(this.id === 'header' ? HEADER : PANE);
    });

    const reachable = isReachable(field);

    expect([reachable, scrolled]).toEqual([true, true]);
  });

  it('with a target left under the sticky header after scrolling, scrolls the pane back by the covered height', () => {
    const { pane, field } = mountPane();
    const scrollTop = trackScrollTop(pane, 500);
    field.scrollIntoView = jest.fn(() => {
      scrollTop.value();
    });
    let calls = 0;
    jest.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function measure(this: Element) {
      if (this.id !== 'field') return asRect(this.id === 'header' ? HEADER : PANE);
      calls += 1;
      const top = calls === 1 ? ABOVE_PANE.top : 80 + (500 - scrollTop.value());
      return asRect({ ...ABOVE_PANE, y: top, top, bottom: top + 20 });
    });

    const reachable = isReachable(field);

    expect([reachable, scrollTop.value()]).toEqual([true, 460]);
  });
});
