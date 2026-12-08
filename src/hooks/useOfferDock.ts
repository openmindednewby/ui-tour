import { useEffect, useState } from 'react';
import { OFFER_EDGE } from '../constants';
import type { DockBox } from '../engine/offerDock';
import { pickOfferCorner } from '../engine/offerDock';
import { OfferCorner } from '../enums/OfferCorner';

const INTERACTIVE_SELECTOR = 'button, a[href], input, select, textarea, [role="button"], [role="link"], [role="tab"], [tabindex]:not([tabindex="-1"])';

function pageControlBoxes(card: HTMLElement): DockBox[] {
  return Array.from(document.querySelectorAll<HTMLElement>(INTERACTIVE_SELECTOR))
    .filter((control) => !card.contains(control) && control.closest('[data-tour-overlay]') === null)
    .map((control) => control.getBoundingClientRect())
    .filter((rect) => rect.width > 0 && rect.height > 0)
    .map((rect) => ({ left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom }));
}

/** The viewport corner where the fixed offer card covers no page control, re-measured as the page changes; bottom-right while `card` is null. */
export function useOfferDock(card: HTMLElement | null, bottomInset: number): OfferCorner {
  const [corner, setCorner] = useState(OfferCorner.BottomRight);
  useEffect(() => {
    if (card === null) return undefined;
    let frame = 0;
    const measure = (): void => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const rect = card.getBoundingClientRect();
        const space = { viewport: { width: window.innerWidth, height: window.innerHeight }, edge: OFFER_EDGE, bottomInset };
        setCorner(pickOfferCorner({ width: rect.width, height: rect.height }, space, pageControlBoxes(card)));
      });
    };
    measure();
    const observer = new MutationObserver(measure);
    observer.observe(document.body, { childList: true, subtree: true });
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [card, bottomInset]);
  return corner;
}
