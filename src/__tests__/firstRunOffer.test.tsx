import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { hasSeenOffer } from '../engine/firstRunStore';
import { TourMode } from '../enums/TourMode';
import { renderTour } from './harness';

let rects: jest.SpyInstance | undefined;

const WIDE_WIDTH = window.innerWidth;

afterEach(() => {
  rects?.mockRestore();
  window.innerWidth = WIDE_WIDTH;
});

function mountControl(rect: DOMRect): HTMLButtonElement {
  const control = document.createElement('button');
  document.body.appendChild(control);
  rects = jest.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function measure(this: Element) {
    if (this === control) return rect;
    return this.getAttribute('data-offer-mode') === 'chip' ? box(0, 0, 300, 44) : box(0, 0, 360, 160);
  });
  return control;
}

function box(left: number, top: number, width: number, height: number): DOMRect {
  return { left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) } as DOMRect;
}

describe('FirstRunOffer', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  it('with a first-time user, shows the tour offer', () => {
    const user = { id: 'u1' };

    renderTour({ withOffer: true, user });

    expect(screen.getByTestId('tour-offer')).toHaveTextContent('Take a 1-minute tour');
  });

  it('when dismissed, hides and is remembered for that user', () => {
    renderTour({ withOffer: true, user: { id: 'u1' } });

    fireEvent.click(screen.getByTestId('tour-offer-dismiss'));

    expect(screen.queryByTestId('tour-offer')).toBeNull();
    expect(hasSeenOffer('u1')).toBe(true);
  });

  it('with a user who dismissed it before, never shows again', () => {
    const first = renderTour({ withOffer: true, user: { id: 'u1' } });
    fireEvent.click(screen.getByTestId('tour-offer-dismiss'));
    first.unmount();

    renderTour({ withOffer: true, user: { id: 'u1' } });

    expect(screen.queryByTestId('tour-offer')).toBeNull();
  });

  it('when a tour is finished, never shows the offer again', () => {
    const harness = renderTour({ withOffer: true, user: { id: 'u2' } });
    act(() => harness.tour().start('danger', TourMode.Guide));
    act(() => harness.tour().next());

    act(() => harness.tour().next());

    expect(screen.queryByTestId('tour-offer')).toBeNull();
    expect(hasSeenOffer('u2')).toBe(true);
  });

  it('with no signed-in user, shows nothing', () => {
    const user = null;

    renderTour({ withOffer: true, user });

    expect(screen.queryByTestId('tour-offer')).toBeNull();
  });

  it('with a bottom inset, lifts the card above it by that many pixels', () => {
    renderTour({ withOffer: true, offerBottomInset: 56, user: { id: 'u3' } });

    const bottom = screen.getByTestId('tour-offer').style.bottom;

    expect(bottom).toBe('68px');
  });

  it('with no bottom inset, keeps the 12px edge gap', () => {
    renderTour({ withOffer: true, user: { id: 'u4' } });

    const bottom = screen.getByTestId('tour-offer').style.bottom;

    expect(bottom).toBe('12px');
  });

  it('with a screen tree that makes its own stacking context, renders the card as a child of the document body', () => {
    renderTour({ withOffer: true, user: { id: 'u5' } });

    const parent = screen.getByTestId('tour-offer').parentElement;

    expect(parent).toBe(document.body);
  });
  it('with a host offer slot on the page, renders the card in flow inside the slot so it never covers the page', () => {
    const slot = document.createElement('div');
    slot.setAttribute('data-tour-offer-slot', '');
    document.body.appendChild(slot);

    renderTour({ withOffer: true, user: { id: 'u6' } });

    const card = screen.getByTestId('tour-offer');
    expect(card.parentElement).toBe(slot);
    expect(card.style.position).not.toBe('fixed');
    slot.remove();
  });
  it('with a chip offer slot on the page, renders the compact chip in flow inside the slot instead of the card', () => {
    const slot = document.createElement('div');
    slot.setAttribute('data-tour-offer-slot', 'chip');
    document.body.appendChild(slot);

    renderTour({ withOffer: true, user: { id: 'u8' } });

    const chip = screen.getByTestId('tour-offer');
    expect(chip.parentElement).toBe(slot);
    expect(chip.getAttribute('data-offer-mode')).toBe('chip');
    expect(chip.style.position).not.toBe('fixed');
    slot.remove();
  });

  it('with a chip offer slot, when the chip is opened, shows the full card outside the slot', () => {
    const slot = document.createElement('div');
    slot.setAttribute('data-tour-offer-slot', 'chip');
    document.body.appendChild(slot);
    renderTour({ withOffer: true, user: { id: 'u9' } });

    fireEvent.click(screen.getByTestId('tour-offer-open'));

    const card = screen.getByTestId('tour-offer');
    expect(card.getAttribute('data-offer-mode')).toBe('card');
    expect(card.parentElement).not.toBe(slot);
    slot.remove();
  });

  it('with a chip offer slot, when the chip is opened, shows the card just under the chip and focuses Start', () => {
    const slot = document.createElement('div');
    slot.setAttribute('data-tour-offer-slot', 'chip');
    document.body.appendChild(slot);
    rects = jest.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function measure(this: Element) {
      return this.getAttribute('data-offer-mode') === 'chip' ? box(220, 65, 165, 44) : box(0, 0, 360, 160);
    });
    renderTour({ withOffer: true, user: { id: 'u10' } });

    fireEvent.click(screen.getByTestId('tour-offer-open'));

    const card = screen.getByTestId('tour-offer');
    expect(card.style.position).toBe('fixed');
    expect(card.style.top).toBe('121px');
    expect(card.style.left).toContain('220px');
    expect(document.activeElement).toBe(screen.getByTestId('tour-offer-start'));
    slot.remove();
  });

  it('with a page control under the bottom-right corner, docks the card where its box leaves the control clickable', async () => {
    const control = mountControl(box(900, 700, 100, 44));

    renderTour({ withOffer: true, user: { id: 'u7' } });

    await waitFor(() => expect(Number.parseFloat(screen.getByTestId('tour-offer').style.right)).toBeGreaterThanOrEqual(1024 - 900));
    control.remove();
  });

  it('on a 360 px wide page, shows the compact chip above the bottom inset instead of the full card', () => {
    window.innerWidth = 360;

    renderTour({ withOffer: true, offerBottomInset: 56, user: { id: 'u11' } });

    const offer = screen.getByTestId('tour-offer');
    expect({ mode: offer.getAttribute('data-offer-mode'), bottom: offer.style.bottom }).toEqual({ mode: 'chip', bottom: '68px' });
  });

  it('on a 360 px wide page, when the chip is opened, shows the full card and focuses Start', () => {
    window.innerWidth = 360;
    renderTour({ withOffer: true, user: { id: 'u12' } });

    fireEvent.click(screen.getByTestId('tour-offer-open'));

    expect(screen.getByTestId('tour-offer').getAttribute('data-offer-mode')).toBe('card');
    expect(document.activeElement).toBe(screen.getByTestId('tour-offer-start'));
  });

  it('on a 1280 px wide page, keeps the full card', () => {
    window.innerWidth = 1280;

    renderTour({ withOffer: true, user: { id: 'u13' } });

    expect(screen.getByTestId('tour-offer').getAttribute('data-offer-mode')).toBe('card');
  });

  it('with controls everywhere the full card could go, shows the compact chip with open and dismiss', async () => {
    const control = mountControl(box(0, 0, 1024, 600));

    renderTour({ withOffer: true, user: { id: 'u8' } });

    await waitFor(() => expect(screen.getByTestId('tour-offer-open')).toBeTruthy());
    expect(screen.getByTestId('tour-offer-dismiss')).toBeTruthy();
    control.remove();
  });

  it('with controls under every spot even the chip could take, hides the offer so it cannot catch a click', async () => {
    const control = mountControl(box(0, 0, 1024, 768));

    renderTour({ withOffer: true, user: { id: 'u9' } });

    await waitFor(() => expect(screen.getByTestId('tour-offer').style.visibility).toBe('hidden'));
    control.remove();
  });
});
