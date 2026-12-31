import { useEffect, useRef } from 'react';
import { useTour } from '../context/TourContext';
import { parseTourLink, withoutTourLink } from '../engine/tourLink';

/** Starts the tour named by `?tour=<id>[&mode=auto]` once a user is signed in, then removes those parameters from the URL. */
export function useTourDeepLink(): void {
  const { tours, modes, user, start } = useTour();
  const startedRef = useRef(false);
  useEffect(() => {
    if (startedRef.current || user === null || typeof window === 'undefined') return;
    const { pathname, search, hash } = window.location;
    const link = parseTourLink(search, tours, modes);
    if (link === null) return;
    startedRef.current = true;
    window.history.replaceState(window.history.state, '', withoutTourLink(pathname, search, hash));
    start(link.tourId, link.mode);
  }, [user, tours, modes, start]);
}
