import { useTourDeepLink } from '../hooks/useTourDeepLink';
import type { TourDeepLinkOptions } from '../hooks/useTourDeepLink';

/** Mount inside `TourProvider` to follow a pasted `?tour=<id>[&mode=auto]` link after sign-in. */
export function TourDeepLink(options: TourDeepLinkOptions): null {
  useTourDeepLink(options);
  return null;
}
