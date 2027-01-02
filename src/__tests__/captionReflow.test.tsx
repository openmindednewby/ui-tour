import { act, screen } from '@testing-library/react';
import { StepAction } from '../enums/StepAction';
import { TourMode } from '../enums/TourMode';
import { renderTour } from './harness';
import type { Tour } from '../types';

const oneStep: Tour = {
  id: 'reflow',
  title: 'Reflow tour',
  category: 'Payments',
  steps: [{ target: 'open-payees', text: 'Upload the file', action: StepAction.None }],
};

const observed: ResizeObserverCallback[] = [];
let captionHeight = 100;

class FakeResizeObserver {
  public constructor(callback: ResizeObserverCallback) {
    observed.push(callback);
  }

  public observe(): void {
    return undefined;
  }

  public disconnect(): void {
    return undefined;
  }

  public unobserve(): void {
    return undefined;
  }
}

function captionTop(): number {
  return Number.parseFloat(screen.getByTestId('tour-caption').style.top);
}

function captionBottom(): number {
  const maxHeight = Number.parseFloat(screen.getByTestId('tour-caption').style.maxHeight);
  return captionTop() + Math.min(captionHeight, Number.isNaN(maxHeight) ? captionHeight : maxHeight);
}

describe('TourCaption placement', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    observed.length = 0;
    captionHeight = 100;
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 360 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 640 });
    Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get: () => captionHeight });
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get: () => 300 });
    Object.defineProperty(window, 'ResizeObserver', { configurable: true, writable: true, value: FakeResizeObserver });
  });

  it('when the caption grows after it was placed, moves it so the whole caption stays inside 360x640', async () => {
    const harness = renderTour({ tours: [oneStep] });
    act(() => harness.tour().start('reflow', TourMode.Show));
    await screen.findByText('Upload the file');
    captionHeight = 600;

    act(() => observed.forEach((callback) => callback([], {} as ResizeObserver)));

    expect(captionTop()).toBeGreaterThanOrEqual(0);
    expect(captionBottom()).toBeLessThanOrEqual(640);
  });

  it('when the window shrinks after the caption was placed, moves it back inside the viewport', async () => {
    const harness = renderTour({ tours: [oneStep] });
    act(() => harness.tour().start('reflow', TourMode.Show));
    await screen.findByText('Upload the file');
    captionHeight = 300;
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 320 });

    act(() => {
      window.dispatchEvent(new Event('resize'));
    });

    expect(captionBottom()).toBeLessThanOrEqual(320);
  });
});
