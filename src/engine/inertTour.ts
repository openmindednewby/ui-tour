import { ALL_TOUR_MODES, NO_FEATURES } from '../constants';
import type { TourMode } from '../enums/TourMode';
import type { TourContextValue } from '../context/TourContext';
import { defaultTourLabels } from '../labels';
import type { TourLabels } from '../labels';
import type { Tour, TourTheme } from '../types';
import { IDLE_VIEW } from './stepEffects';
import { IDLE_RUN } from './tourRun';

const ignore = (): void => undefined;

export function inertTour(tours: readonly Tour[], theme: TourTheme, labels?: Partial<TourLabels>, modes: readonly TourMode[] = ALL_TOUR_MODES): TourContextValue {
  return {
    active: null,
    paused: false,
    pickerOpen: false,
    pickerTour: null,
    pickerNotice: '',
    skipped: 0,
    start: ignore,
    next: ignore,
    skipOptional: ignore,
    back: ignore,
    end: ignore,
    togglePause: ignore,
    openPicker: ignore,
    showInPicker: ignore,
    tellInPicker: ignore,
    closePicker: ignore,
    tours,
    theme,
    labels: { ...defaultTourLabels, ...labels },
    modes,
    user: null,
    allowWrites: false,
    testTenant: false,
    vars: {},
    view: IDLE_VIEW,
    cursor: null,
    ripple: null,
    awaitingAction: false,
    features: NO_FEATURES,
    waitingForUser: false,
    run: IDLE_RUN,
  };
}
