import { TOUR_LINK_MODE_PARAM, TOUR_LINK_PARAM } from './tourLinkAddress';

export const DEFAULT_WISH_KEEP_MS = 900_000;

export interface TourWish {
  tourId: string;
  mode: string | null;
}

interface KeptWish {
  tourId?: unknown;
  mode?: unknown;
  at?: unknown;
}

const notStored = new Map<string, string>();

function keep(storageKey: string, value: string): void {
  try {
    sessionStorage.setItem(storageKey, value);
  } catch {
    notStored.set(storageKey, value);
  }
}

function takeStored(storageKey: string): string | null {
  const held = notStored.get(storageKey) ?? null;
  notStored.delete(storageKey);
  try {
    const stored = sessionStorage.getItem(storageKey);
    sessionStorage.removeItem(storageKey);
    return stored ?? held;
  } catch {
    return held;
  }
}

function parseKept(value: string | null): KeptWish | null {
  try {
    return JSON.parse(value ?? 'null') as KeptWish | null;
  } catch {
    return null;
  }
}

/** The tour and mode the address asks for, unchecked; null without a tour. */
export function readTourWish(search: string): TourWish | null {
  const params = new URLSearchParams(search);
  const tourId = params.get(TOUR_LINK_PARAM) ?? '';
  return tourId === '' ? null : { tourId, mode: params.get(TOUR_LINK_MODE_PARAM) };
}

/** Takes the two link parameters out of the address, without a history entry. */
export function cleanTourAddress(): void {
  const url = new URL(window.location.href);
  url.searchParams.delete(TOUR_LINK_PARAM);
  url.searchParams.delete(TOUR_LINK_MODE_PARAM);
  window.history.replaceState(window.history.state, '', url.href);
}

/** Call once where the app starts: keeps the tour the address asks for in this tab through a sign-in, and cleans the address. */
export function noteTourLink(storageKey: string): void {
  if (typeof window === 'undefined' || typeof window.location === 'undefined') return;
  const wish = readTourWish(window.location.search);
  if (wish === null) return;
  keep(storageKey, JSON.stringify({ ...wish, at: Date.now() }));
  cleanTourAddress();
}

/** The tour kept by `noteTourLink`, given once; null when it is older than `keepMs`. */
export function takeTourWish(storageKey: string, keepMs: number = DEFAULT_WISH_KEEP_MS): TourWish | null {
  const kept = parseKept(takeStored(storageKey));
  if (typeof kept?.tourId !== 'string' || typeof kept.at !== 'number') return null;
  const age = Date.now() - kept.at;
  if (age < 0 || age > keepMs) return null;
  return { tourId: kept.tourId, mode: typeof kept.mode === 'string' ? kept.mode : null };
}
