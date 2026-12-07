import { useEffect, useState } from 'react';

const OFFER_SLOT_SELECTOR = '[data-tour-offer-slot]';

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
