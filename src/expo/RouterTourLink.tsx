import { useEffect } from 'react';
import { useGlobalSearchParams, useRouter } from 'expo-router';
import { TOUR_LINK_MODE_PARAM, TOUR_LINK_PARAM, useTourDeepLink } from '@dloizides/ui-tour';
import type { TourDeepLinkOptions } from '@dloizides/ui-tour';

/** Follows a tour link and takes its parameters out of the page the router holds, or it would write them back. */
export function RouterTourLink(options: TourDeepLinkOptions): null {
  useTourDeepLink(options);
  const { setParams } = useRouter();
  const isHeld = useGlobalSearchParams()[TOUR_LINK_PARAM] !== undefined;
  const isReady = options.ready !== false;
  useEffect(() => {
    if (isHeld && isReady) setParams({ [TOUR_LINK_PARAM]: undefined, [TOUR_LINK_MODE_PARAM]: undefined });
  }, [isHeld, isReady, setParams]);
  return null;
}
