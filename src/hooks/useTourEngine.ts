import { useMemo } from 'react';
import type { TourMode } from '../enums/TourMode';
import type { TourContextValue } from '../context/TourContext';
import { stepOf } from '../engine/stepEffects';
import { defaultTourLabels } from '../labels';
import type { TourLabels } from '../labels';
import type { Tour, TourEvent, TourFeatures, TourRun, TourTheme, TourTiming, TourUser, TourVars } from '../types';
import { showClickPending } from './showClickPending';
import { useGuideAwait } from './useGuideAwait';
import { useAutoAdvance, useRectTracking, useTourKeys } from './useStepListeners';
import { useStepRunner } from './useStepRunner';
import { useTourControls } from './useTourControls';
import { useRunWatch, useTourRun } from './useTourRun';

export interface TourEngineOptions {
  tours: readonly Tour[];
  navigate: (route: string) => void;
  getPathname: () => string;
  onEvent?: (event: TourEvent) => void;
  onRunResult?: (run: TourRun) => void;
  user: TourUser | null;
  allowWrites: boolean;
  testTenant: boolean;
  vars: TourVars;
  timing: TourTiming;
  theme: TourTheme;
  labels?: Partial<TourLabels>;
  modes: readonly TourMode[];
  features: TourFeatures;
}

export function useTourEngine(options: TourEngineOptions): TourContextValue {
  const tracker = useTourRun(options.onEvent, options.onRunResult);
  const controls = useTourControls({ ...options, onEvent: tracker.onEvent });
  const runner = useStepRunner({ ...options, active: controls.active, onSkip: controls.skipOptional });
  const action = stepOf(options.tours, controls.active)?.action ?? null;
  const guideAwaits = useGuideAwait({ active: controls.active, phase: runner.view.phase, action, nodeRef: runner.nodeRef, next: controls.next, delayMs: options.timing.guideAdvanceMs });
  const awaitingAction = guideAwaits || showClickPending(controls.active, runner.view.phase, action);
  useTourKeys(controls, awaitingAction);
  useRunWatch(controls.active, runner.view.phase, tracker);
  useAutoAdvance(controls.active, runner.view.phase, controls.paused, options.timing.autoMs, controls.next);
  useRectTracking(runner.view.phase, runner.refreshRect);
  const labels = useMemo(() => ({ ...defaultTourLabels, ...options.labels }), [options.labels]);
  return {
    ...controls,
    tours: options.tours,
    theme: options.theme,
    labels,
    modes: options.modes,
    features: options.features,
    waitingForUser: false,
    user: options.user,
    vars: options.vars,
    view: runner.view,
    cursor: runner.cursor,
    ripple: runner.ripple,
    awaitingAction,
    run: tracker.run,
  };
}
