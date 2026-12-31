import { createContext, useContext } from 'react';
import type { TourMode } from '../enums/TourMode';
import type { TourControls } from '../hooks/useTourControls';
import type { FilledTourLabels } from '../labels';
import type { Point, StepView, Tour, TourFeatures, TourRun, TourTheme, TourUser, TourVars } from '../types';

export interface TourContextValue extends TourControls {
  tours: readonly Tour[];
  theme: TourTheme;
  labels: FilledTourLabels;
  modes: readonly TourMode[];
  user: TourUser | null;
  allowWrites: boolean;
  testTenant: boolean;
  vars: TourVars;
  view: StepView;
  cursor: Point | null;
  ripple: Point | null;
  awaitingAction: boolean;
  features: TourFeatures;
  waitingForUser: boolean;
  run: TourRun;
}

export const TourContext = createContext<TourContextValue | null>(null);

/** Returns the tour controls and state; must be called inside `TourProvider`. */
export function useTour(): TourContextValue {
  const value = useContext(TourContext);
  if (value === null) throw new Error('useTour must be used inside TourProvider');
  return value;
}
