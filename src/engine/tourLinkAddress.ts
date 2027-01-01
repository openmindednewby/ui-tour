export const TOUR_LINK_PARAM = 'tour';
export const TOUR_LINK_MODE_PARAM = 'mode';

/** The same URL without the tour and mode parameters. */
export function withoutTourLink(pathname: string, search: string, hash: string): string {
  const params = new URLSearchParams(search);
  params.delete(TOUR_LINK_PARAM);
  params.delete(TOUR_LINK_MODE_PARAM);
  const rest = params.toString();
  return `${pathname}${rest === '' ? '' : `?${rest}`}${hash}`;
}

/** The link that opens a tour: `address` with the tour and, when given, its mode. */
export function buildTourLink(address: string, tourId: string, mode?: string): string {
  const url = new URL(address);
  url.searchParams.set(TOUR_LINK_PARAM, tourId);
  if (mode !== undefined) url.searchParams.set(TOUR_LINK_MODE_PARAM, mode);
  return url.toString();
}
