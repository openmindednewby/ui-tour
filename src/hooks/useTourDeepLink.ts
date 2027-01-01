import { useEffect, useRef } from 'react';
import { useTour } from '../context/TourContext';
import { writePolicyOf } from '../dom/forbidden';
import { parseTourLink, safeLinkMode, withoutTourLink } from '../engine/tourLink';

/** Starts the tour named by `?tour=<id>[&mode=auto]` once a user is signed in, then removes those parameters from the URL; a tour that may write starts in Auto from a link only on a test tenant. */
export function useTourDeepLink(): void {
  const { tours, modes, user, allowWrites, testTenant, start } = useTour();
  const startedRef = useRef(false);
  useEffect(() => {
    if (startedRef.current || user === null || typeof window === 'undefined') return;
    const { pathname, search, hash } = window.location;
    const link = parseTourLink(search, tours, modes);
    const tour = tours.find((candidate) => candidate.id === link?.tourId);
    if (link === null || tour === undefined) return;
    startedRef.current = true;
    window.history.replaceState(window.history.state, '', withoutTourLink(pathname, search, hash));
    const mode = safeLinkMode(link.mode, writePolicyOf(tour, allowWrites, testTenant), modes, testTenant);
    if (mode !== null) start(link.tourId, mode);
  }, [user, tours, modes, allowWrites, testTenant, start]);
}
