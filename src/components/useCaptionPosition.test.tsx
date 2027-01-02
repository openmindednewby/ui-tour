import { act, render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { askCaptionAway } from '../dom/captionAway';
import type { TargetRect } from '../types';
import { useCaptionPosition } from './useCaptionPosition';

const CAPTION = { width: 200, height: 100 };

function Probe({ rect, step }: { rect: TargetRect | null; step: number }): ReactElement {
  const { ref, position } = useCaptionPosition(rect, step);
  return <div ref={ref} data-testid="cap" data-left={position.left} data-top={position.top} />;
}

function spotOf(): { left: number; top: number } {
  const node = screen.getByTestId('cap');
  return { left: Number(node.dataset.left), top: Number(node.dataset.top) };
}

function covers(spot: { left: number; top: number }, rect: TargetRect): boolean {
  const apartX = spot.left + CAPTION.width <= rect.left || spot.left >= rect.left + rect.width;
  const apartY = spot.top + CAPTION.height <= rect.top || spot.top >= rect.top + rect.height;
  return !apartX && !apartY;
}

beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get: () => CAPTION.width });
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get: () => CAPTION.height });
});

describe('useCaptionPosition', () => {
  it('with the target moving and the page scrolling inside one step, keeps the first spot', () => {
    const view = render(<Probe rect={{ left: 400, top: 300, width: 100, height: 40 }} step={3} />);
    const first = spotOf();

    view.rerender(<Probe rect={{ left: 400, top: 310, width: 100, height: 40 }} step={3} />);
    view.rerender(<Probe rect={{ left: 400, top: 290, width: 100, height: 40 }} step={3} />);
    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });

    expect(spotOf()).toEqual(first);
  });

  it('with the next step, places the caption again beside the new target', () => {
    const view = render(<Probe rect={{ left: 400, top: 300, width: 100, height: 40 }} step={3} />);

    view.rerender(<Probe rect={{ left: 400, top: 20, width: 100, height: 40 }} step={4} />);

    expect(spotOf()).toEqual({ left: 350, top: 76 });
  });

  it('with the engine asking the caption off the target it must press, places it clear of that target', () => {
    const target = { left: 400, top: 650, width: 100, height: 40 };
    render(<Probe rect={null} step={2} />);

    act(() => {
      askCaptionAway(target);
    });

    expect(covers(spotOf(), target)).toBe(false);
  });
});

describe('useCaptionPosition with a tall caption', () => {
  const TALL = { width: 300, height: 420 };

  beforeEach(() => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 360 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 640 });
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get: () => TALL.width });
    Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get: () => TALL.height });
  });

  it('with a stale rect from before a modal scrolled and the live target low, places it off the live target', () => {
    const stale = { left: 100, top: 120, width: 160, height: 44 };
    const live = { left: 100, top: 560, width: 160, height: 44 };
    render(<Probe rect={stale} step={5} />);

    act(() => {
      askCaptionAway(live);
    });

    const spot = spotOf();
    expect(spot.top + TALL.height <= live.top).toBe(true);
  });
});
