import type { TourMode } from '../enums/TourMode';
import type { Tour } from '../types';

export const TOUR_LINK_PARAM = 'tour';
export const TOUR_LINK_MODE_PARAM = 'mode';

export interface TourLink {
  tourId: string;
  mode: TourMode;
}

/** Reads `?tour=<id>[&mode=<mode>]`; null unless the id is a known tour; a mode the app does not offer falls back to the first. */
export function parseTourLink(search: string, tours: readonly Tour[], modes: readonly TourMode[]): TourLink | null {
  const params = new URLSearchParams(search);
  const tourId = params.get(TOUR_LINK_PARAM);
  const firstMode = modes[0];
  if (tourId === null || firstMode === undefined || !tours.some((tour) => tour.id === tourId)) return null;
  const asked = modes.find((mode) => mode === params.get(TOUR_LINK_MODE_PARAM));
  return { tourId, mode: asked ?? firstMode };
}

/** The same URL without the tour and mode parameters. */
export function withoutTourLink(pathname: string, search: string, hash: string): string {
  const params = new URLSearchParams(search);
  params.delete(TOUR_LINK_PARAM);
  params.delete(TOUR_LINK_MODE_PARAM);
  const rest = params.toString();
  return `${pathname}${rest === '' ? '' : `?${rest}`}${hash}`;
}
