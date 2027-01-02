import { act, screen, waitFor } from '@testing-library/react';
import { TourMode } from '../enums/TourMode';
import { renderTour } from './harness';

const CAPTION = { width: 300, height: 420 };
const LOW_BUTTON = { left: 100, top: 560, width: 160, height: 44 };

interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

function boxOf(left: number, top: number, width: number, height: number): DOMRect {
  return { left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) };
}

function captionBox(): Box | null {
  const caption = screen.queryByTestId('tour-caption');
  if (caption === null) return null;
  const left = Number.parseFloat(caption.style.left);
  const top = Number.parseFloat(caption.style.top);
  const maxHeight = Number.parseFloat(caption.style.maxHeight);
  const height = Number.isNaN(maxHeight) ? CAPTION.height : Math.min(CAPTION.height, maxHeight);
  return boxOf(left, top, CAPTION.width, height);
}

function isIn(box: Box, x: number, y: number): boolean {
  return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
}

function hitAt(x: number, y: number): Element | null {
  const box = captionBox();
  if (box !== null && isIn(box, x, y)) return screen.getByTestId('tour-caption');
  return screen.getByTestId('open-payees');
}

describe('TourCaption in Auto with a low target and a tall caption', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 360 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 640 });
    Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get: () => CAPTION.height });
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get: () => CAPTION.width });
    document.elementFromPoint = hitAt;
  });

  afterEach(() => {
    Reflect.deleteProperty(document, 'elementFromPoint');
  });

  it('with no target rect while the step runs and the caption on the press point, moves it off the live target and presses', async () => {
    const onPayees = jest.fn();
    const harness = renderTour({ onPayees, timing: { autoMs: 60000 } });
    jest.spyOn(screen.getByTestId('open-payees'), 'getBoundingClientRect').mockReturnValue(boxOf(LOW_BUTTON.left, LOW_BUTTON.top, LOW_BUTTON.width, LOW_BUTTON.height));

    act(() => harness.tour().start('payees', TourMode.Auto));

    await waitFor(() => expect(onPayees).toHaveBeenCalledTimes(1));
    expect(harness.tour().view.refusedName).toBe('');
  });
});
