import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { hasSeenOffer } from '../engine/firstRunStore';
import { TourMode } from '../enums/TourMode';
import { renderTour } from './harness';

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
  it('with a page control under the bottom-right corner, docks the card in a corner that leaves the control clickable', async () => {
    const control = document.createElement('button');
    document.body.appendChild(control);
    const rects = jest.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function measure(this: Element) {
      return this === control ? box(900, 700, 100, 44) : box(0, 0, 360, 160);
    });

    renderTour({ withOffer: true, user: { id: 'u7' } });

    await waitFor(() => expect(screen.getByTestId('tour-offer').style.left).toBe('12px'));
    expect(screen.getByTestId('tour-offer').style.right).toBe('');
    rects.mockRestore();
    control.remove();
  });
});
