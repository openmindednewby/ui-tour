import type { TourRunFailure } from './TourRunFailure';

export interface TourLocator {
  count(): Promise<number>;
  click(): Promise<void>;
  getAttribute(name: string, options?: { timeout?: number }): Promise<string | null>;
  nth(index: number): TourLocator;
  first(): TourLocator;
}

export interface TourPage {
  locator(selector: string): TourLocator;
  keyboard: { press(key: string): Promise<void> };
  waitForTimeout(ms: number): Promise<void>;
}

export interface WaitingStep {
  tourId: string;
  step: number;
}

export interface PlayToursOptions {
  ids?: readonly string[];
  openPicker?: (page: TourPage) => Promise<void>;
  stepTimeoutMs?: number;
  pollMs?: number;
  maxSkippedRatio?: number;
  /** Does the person's part on a `waitForUser` step; without it such a tour fails as waiting for the person. */
  onWaiting?: (page: TourPage, waiting: WaitingStep) => Promise<void>;
}

export interface TourRunResult {
  tourId: string;
  passed: boolean;
  step: number;
  steps: number;
  skipped: number;
  reason?: TourRunFailure;
  message?: string;
}
