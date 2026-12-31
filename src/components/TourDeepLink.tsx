import { useTourDeepLink } from '../hooks/useTourDeepLink';

/** Mount inside `TourProvider` to start the tour a pasted `?tour=<id>[&mode=auto]` link names, after sign-in. */
export function TourDeepLink(): null {
  useTourDeepLink();
  return null;
}
