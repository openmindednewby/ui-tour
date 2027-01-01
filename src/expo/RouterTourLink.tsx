import { useEffect } from 'react';
import { useGlobalSearchParams, useRouter } from 'expo-router';
import { TOUR_LINK_MODE_PARAM, TOUR_LINK_PARAM, useTourDeepLink } from '@dloizides/ui-tour';
import type { TourDeepLinkOptions } from '@dloizides/ui-tour';

function isStillInAddress(): boolean {
  return typeof window.location !== 'undefined' && new URLSearchParams(window.location.search).has(TOUR_LINK_PARAM);
}

/** Follows a tour link and, once it has left the address, takes its parameters out of the page the router holds, or it would write them back. */
export function RouterTourLink(options: TourDeepLinkOptions): null {
  useTourDeepLink(options);
  const { setParams } = useRouter();
  const isHeldOnly = useGlobalSearchParams()[TOUR_LINK_PARAM] !== undefined && !isStillInAddress();
  useEffect(() => {
    if (isHeldOnly) setParams({ [TOUR_LINK_PARAM]: undefined, [TOUR_LINK_MODE_PARAM]: undefined });
  }, [isHeldOnly, setParams]);
  return null;
}
