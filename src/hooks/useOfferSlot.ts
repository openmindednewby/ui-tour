import { useEffect, useState } from 'react';

const OFFER_SLOT_ATTR = 'data-tour-offer-slot';
const OFFER_SLOT_SELECTOR = `[${OFFER_SLOT_ATTR}]`;
const CHIP_SLOT = 'chip';

/** `true` when the host marks its slot `data-tour-offer-slot="chip"`: the compact chip sits in flow there, never the card. */
export function isChipSlot(slot: HTMLElement | null): boolean {
  return slot?.getAttribute(OFFER_SLOT_ATTR) === CHIP_SLOT;
}

/** The host element marked `data-tour-offer-slot`, tracked as the page changes; null when the page has none. */
export function useOfferSlot(enabled: boolean): HTMLElement | null {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => {
    if (!enabled) return undefined;
    const sync = (): void => setSlot(document.querySelector<HTMLElement>(OFFER_SLOT_SELECTOR));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [enabled]);
  return slot;
}
