import { useEffect, useRef } from 'react';
import { useTour } from '../context/TourContext';
import type { TourContextValue } from '../context/TourContext';
import { writePolicyOf } from '../dom/forbidden';
import { safeLinkMode } from '../engine/tourLink';
import { cleanTourAddress, noteTourLink, readTourWish, takeTourWish } from '../engine/tourWish';
import type { TourWish } from '../engine/tourWish';
import { TourLinkRefusal } from '../enums/TourLinkRefusal';
import type { TourMode } from '../enums/TourMode';
import type { Tour } from '../types';

export interface TourDeepLinkOptions {
  /** With the key given to `noteTourLink`, the link outlives a sign-in; without it the link is read from the address. */
  storageKey?: string;
  keepMs?: number;
  /** False while the app does not know yet what this user may play. */
  ready?: boolean;
  defaultMode?: TourMode;
  /** False opens the tour list at the tour, and the person presses start. */
  mayAutoStart?: (tour: Tour) => boolean;
  isAvailable?: (tour: Tour) => boolean;
  /** The list opens with the sentence this returns. `tourId` is text from the link: never use it as HTML or as an address. */
  onRefused?: (tourId: string, reason: TourLinkRefusal) => string;
}

function takeWish({ storageKey, keepMs, onRefused }: TourDeepLinkOptions, tours: readonly Tour[]): TourWish | null {
  if (storageKey !== undefined) {
    noteTourLink(storageKey);
    return takeTourWish(storageKey, keepMs);
  }
  const wish = readTourWish(window.location.search);
  const isLeftToApp = onRefused === undefined && !tours.some((tour) => tour.id === wish?.tourId);
  if (wish === null || isLeftToApp) return null;
  cleanTourAddress();
  return wish;
}

function modeFor(wish: TourWish, tour: Tour, defaultMode: TourMode | undefined, context: TourContextValue): TourMode | null {
  const { modes, allowWrites, testTenant } = context;
  const asked = modes.find((mode) => mode === wish.mode) ?? modes.find((mode) => mode === defaultMode) ?? modes[0];
  return asked === undefined ? null : safeLinkMode(asked, writePolicyOf(tour, allowWrites, testTenant), modes, testTenant);
}

function follow(wish: TourWish, options: TourDeepLinkOptions, context: TourContextValue): void {
  const tour = context.tours.find((candidate) => candidate.id === wish.tourId);
  if (tour === undefined || options.isAvailable?.(tour) === false) {
    const reason = tour === undefined ? TourLinkRefusal.Unknown : TourLinkRefusal.Unavailable;
    context.tellInPicker(options.onRefused?.(wish.tourId, reason) ?? '');
    return;
  }
  const mode = modeFor(wish, tour, options.defaultMode, context);
  if (options.mayAutoStart?.(tour) === false) context.showInPicker(tour.id, mode ?? undefined);
  else if (mode !== null) context.start(tour.id, mode);
}

/** Starts the tour a `?tour=<id>[&mode=auto]` link asks for, once a user is signed in; a tour that may write starts in Auto from a link only on a test tenant. */
export function useTourDeepLink(options: TourDeepLinkOptions = {}): void {
  const context = useTour();
  const latest = useRef({ options, context });
  latest.current = { options, context };
  const doneRef = useRef(false);
  const { tours, user } = context;
  const isReady = user !== null && options.ready !== false;
  useEffect(() => {
    const now = latest.current;
    if (!isReady || doneRef.current || typeof window === 'undefined') return;
    const wish = takeWish(now.options, tours);
    if (wish === null) return;
    doneRef.current = true;
    follow(wish, now.options, now.context);
  }, [isReady, tours]);
}
