import { useMemo } from 'react';
import { TourMode } from '../enums/TourMode';
import type { TourContextValue } from '../context/TourContext';
import { autoDelayOf, stepOf } from '../engine/stepEffects';
import { liveTargetHolds } from '../engine/liveTargetHolds';
import { waitsForUser } from '../engine/waitsForUser';
import { StepPhase } from '../enums/StepPhase';
import { defaultTourLabels } from '../labels';
import type { TourLabels } from '../labels';
import type { Tour, TourEvent, TourFeatures, TourRun, TourTheme, TourTiming, TourUser, TourVars } from '../types';
import { showClickPending } from './showClickPending';
import { useGuideAwait } from './useGuideAwait';
import { useAutoAdvance, useRectTracking, useTourKeys } from './useStepListeners';
import { useStepRunner } from './useStepRunner';
import { useTourControls } from './useTourControls';
import { useRunWatch, useTourRun } from './useTourRun';
import { useUserWait } from './useUserWait';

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
  const { controls, isCurrent } = useTourControls({ ...options, onEvent: tracker.onEvent });
  const { active, paused } = controls;
  const { features, timing } = options;
  const autoPaused = paused && active?.mode === TourMode.Auto;
  const runner = useStepRunner({ ...options, active, onSkip: controls.skipOptional, isCurrent, held: features.pauseButtonEnabled && autoPaused });
  const { phase } = runner.view;
  const step = stepOf(options.tours, active);
  const userActs = waitsForUser(step);
  const action = userActs ? null : (step?.action ?? null);
  const isInTarget = (node: EventTarget | null): boolean => step !== null && liveTargetHolds(runner.nodeRef.current, step, runner.varsOf(), node);
  const waitingForUser = useUserWait({ active, phase, step, isInTarget, next: controls.next, delayMs: timing.guideAdvanceMs, paused: autoPaused });
  const guideAwaits = useGuideAwait({ active, phase, action, nodeRef: runner.nodeRef, next: controls.next, delayMs: timing.guideAdvanceMs });
  const autoBlocks = features.pauseButtonEnabled || features.markBeforePressEnabled;
  const userStepLoads = userActs && phase === StepPhase.Loading;
  const awaitingAction = waitingForUser || userStepLoads || guideAwaits || showClickPending(active, phase, action, autoBlocks);
  useTourKeys(controls, { nextBlocked: awaitingAction, fieldKeys: features.fieldKeysEnabled || userActs, isPersonsTarget: (node) => userActs && isInTarget(node) });
  useRunWatch(active, phase, tracker);
  useAutoAdvance(userActs ? null : active, phase, paused, autoDelayOf(runner.view, timing.autoMs), controls.next);
  useRectTracking(phase, runner.refreshRect);
  const labels = useMemo(() => ({ ...defaultTourLabels, ...options.labels }), [options.labels]);
  return {
    ...controls,
    tours: options.tours,
    theme: options.theme,
    labels,
    modes: options.modes,
    features,
    waitingForUser,
    user: options.user,
    allowWrites: options.allowWrites,
    testTenant: options.testTenant,
    vars: options.vars,
    view: runner.view,
    cursor: runner.cursor,
    ripple: runner.ripple,
    awaitingAction,
    run: tracker.run,
  };
}
