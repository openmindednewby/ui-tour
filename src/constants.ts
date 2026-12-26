import { TourMode } from './enums/TourMode';
import type { TourFeatures, TourTiming } from './types';

export const ALL_TOUR_MODES: readonly TourMode[] = [TourMode.Guide, TourMode.Show, TourMode.Auto];

export const DEFAULT_TIMING: TourTiming = {
  autoMs: 2000,
  waitMs: 8000,
  cursorMs: 800,
  typeMs: 45,
  guideAdvanceMs: 600,
};

export const NO_FEATURES: TourFeatures = {
  pauseButtonEnabled: false,
  fieldKeysEnabled: false,
  markBeforePressEnabled: false,
};

export const RIPPLE_MS = 700;
export const STALL_SLACK_MS = 1000;
export const RING_PADDING = 6;
export const MIN_HIT = 44;
export const DISABLED_OPACITY = 0.5;
export const LAYER_Z = 2147483640;
export const OFFER_EDGE = 12;
export const OFFER_CARD_MIN_VIEWPORT = 768;
