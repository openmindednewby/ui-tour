import { useMemo } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Platform } from 'react-native';
import { ALL_TOUR_MODES, DEFAULT_TIMING, NO_FEATURES } from '../constants';
import { TourContext } from '../context/TourContext';
import type { TourMode } from '../enums/TourMode';
import { inertTour } from '../engine/inertTour';
import { runStateAttribute } from '../engine/tourRun';
import { useModalFocus } from '../hooks/useModalFocus';
import { useTourEngine } from '../hooks/useTourEngine';
import type { TourLabels } from '../labels';
import type { Tour, TourEvent, TourFeatures, TourRun, TourTheme, TourTiming, TourUser, TourVars } from '../types';
import { TourOverlay } from './TourOverlay';

export interface TourProviderProps {
  tours: readonly Tour[];
  navigate: (route: string) => void;
  theme: TourTheme;
  onEvent?: (event: TourEvent) => void;
  onRunResult?: (run: TourRun) => void;
  user?: TourUser | null;
  labels?: Partial<TourLabels>;
  allowWrites?: boolean;
  testTenant?: boolean;
  vars?: TourVars;
  timing?: Partial<TourTiming>;
  getPathname?: () => string;
  modes?: readonly TourMode[];
  features?: Partial<TourFeatures>;
  children?: ReactNode;
}

const NO_VARS: TourVars = {};

function currentPathname(): string {
  return typeof window === 'undefined' ? '' : `${window.location.pathname}${window.location.search}`;
}

function WebTourProvider(props: TourProviderProps): ReactElement {
  const timing = useMemo(() => ({ ...DEFAULT_TIMING, ...props.timing }), [props.timing]);
  const features = useMemo(() => ({ ...NO_FEATURES, ...props.features }), [props.features]);
  const value = useTourEngine({
    tours: props.tours,
    navigate: props.navigate,
    getPathname: props.getPathname ?? currentPathname,
    onEvent: props.onEvent,
    onRunResult: props.onRunResult,
    user: props.user ?? null,
    allowWrites: props.allowWrites === true,
    testTenant: props.testTenant === true,
    vars: props.vars ?? NO_VARS,
    timing,
    theme: props.theme,
    labels: props.labels,
    modes: props.modes ?? ALL_TOUR_MODES,
    features,
  });
  useModalFocus(value.active !== null && !value.pickerOpen);
  return (
    <TourContext.Provider value={value}>
      {props.children}
      <TourOverlay />
      <div hidden data-testid="tour-run-state" data-tour-run-state={runStateAttribute(value.run)} data-tour-run-tour={value.run.tourId} data-tour-run-reason={value.run.reason ?? ''} />
    </TourContext.Provider>
  );
}

function NativeTourProvider({ tours, theme, labels, modes, children }: TourProviderProps): ReactElement {
  const value = useMemo(() => inertTour(tours, theme, labels, modes), [tours, theme, labels, modes]);
  return <TourContext.Provider value={value}>{children}</TourContext.Provider>;
}

/** Runs guided tours over the app (web only); on native it renders children and the tour API does nothing. */
export function TourProvider(props: TourProviderProps): ReactElement {
  return Platform.OS === 'web' ? <WebTourProvider {...props} /> : <NativeTourProvider {...props} />;
}
