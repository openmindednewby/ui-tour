import { useEffect, useRef, useState } from 'react';
import { MIN_HIT, OFFER_EDGE } from '../constants';
import type { DockBox, DockSize, OfferDock } from '../engine/offerDock';
import { initialOfferDock, pickOfferDock } from '../engine/offerDock';
import { OfferDockMode } from '../enums/OfferDockMode';

export const OFFER_MODE_ATTR = 'data-offer-mode';
const INTERACTIVE_SELECTOR = 'button, a[href], input, select, textarea, [role="button"], [role="link"], [role="tab"], [tabindex]:not([tabindex="-1"])';
const CHIP_HITS_WIDE = 7;
const SERVER_WIDTH = Number.POSITIVE_INFINITY;

function pageControlBoxes(): DockBox[] {
  return Array.from(document.querySelectorAll<HTMLElement>(INTERACTIVE_SELECTOR))
    .filter((control) => control.closest('[data-tour-overlay]') === null)
    .map((control) => control.getBoundingClientRect())
    .filter((rect) => rect.width > 0 && rect.height > 0)
    .map((rect) => ({ left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom }));
}

function sameDock(a: OfferDock, b: OfferDock): boolean {
  return a.mode === b.mode && a.spot?.right === b.spot?.right && a.spot?.bottom === b.spot?.bottom;
}

/** Where the fixed offer covers no page control: full card, compact chip (always on a narrow page) or hidden; re-measured on DOM change, resize and scroll. */
export function useOfferDock(element: HTMLElement | null, bottomInset: number): OfferDock {
  const [dock, setDock] = useState<OfferDock>(() => initialOfferDock(typeof window === 'undefined' ? SERVER_WIDTH : window.innerWidth, bottomInset));
  const sizes = useRef<{ card: DockSize | null; chip: DockSize }>({ card: null, chip: { width: MIN_HIT * CHIP_HITS_WIDE, height: MIN_HIT } });
  useEffect(() => {
    if (element === null) return undefined;
    let frame = 0;
    const measure = (): void => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const rect = element.getBoundingClientRect();
        const size = { width: rect.width, height: rect.height };
        if (element.getAttribute(OFFER_MODE_ATTR) === OfferDockMode.Chip) sizes.current.chip = size;
        else sizes.current.card = size;
        const space = { viewport: { width: window.innerWidth, height: window.innerHeight }, edge: OFFER_EDGE, bottomInset };
        const next = pickOfferDock(sizes.current.card ?? size, sizes.current.chip, space, pageControlBoxes());
        setDock((prev) => (sameDock(prev, next) ? prev : next));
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
  }, [element, bottomInset]);
  return dock;
}
