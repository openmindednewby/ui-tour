import { useCallback, useEffect, useRef, useState } from 'react';
import type { MutableRefObject } from 'react';
import { rectOf } from '../dom/pointer';
import { ACTED_VIEW, applyOutcome, cursorMover, IDLE_VIEW, LOADING_VIEW, skipsInAuto, stepOf, tourOf } from '../engine/stepEffects';
import { waitWhile } from '../dom/waitForTarget';
import { waitsForUser } from '../engine/waitsForUser';
import { runStep } from '../engine/runStep';
import type { StepRules } from '../engine/actRules';
import { hasActed, markActed } from '../engine/tourSession';
import { writePolicyOf } from '../dom/forbidden';
import { browserFetch } from '../dom/upload';
import { StepPhase } from '../enums/StepPhase';
import { TourMode } from '../enums/TourMode';
import { STALL_SLACK_MS } from '../constants';
import type { ActiveTour, Point, StepView, TargetRect, Tour, TourFeatures, TourTiming, TourVars } from '../types';

const WAITS_PER_STEP = 2;
const WAITS_PER_STRICT_STEP = 5;

function withRect(view: StepView, rect: TargetRect): StepView {
  const { left, top, width, height } = view.rect ?? {};
  const isSame = left === rect.left && top === rect.top && width === rect.width && height === rect.height;
  return isSame ? view : { ...view, rect };
}

export interface StepRunnerOptions {
  tours: readonly Tour[];
  active: ActiveTour | null;
  navigate: (route: string) => void;
  getPathname: () => string;
  vars: TourVars;
  timing: TourTiming;
  allowWrites: boolean;
  testTenant: boolean;
  held: boolean;
  isCurrent: (candidate: ActiveTour) => boolean;
  features: TourFeatures;
  onSkip: () => void;
}

export interface StepRunner {
  view: StepView;
  cursor: Point | null;
  ripple: Point | null;
  nodeRef: MutableRefObject<Element | null>;
  refreshRect: () => void;
  varsOf: () => TourVars;
}

function stallMsOf({ step, strict }: StepRules, timing: TourTiming): number {
  const waits = strict ? WAITS_PER_STRICT_STEP : WAITS_PER_STEP;
  return waits * (step.wait ?? timing.waitMs) + timing.cursorMs + timing.typeMs * (step.value?.length ?? 0) + STALL_SLACK_MS;
}

function rulesOf({ tours, allowWrites, testTenant, features }: StepRunnerOptions, active: ActiveTour): StepRules | null {
  const tour = tourOf(tours, active);
  const step = stepOf(tours, active);
  if (tour === null || step === null) return null;
  const waitingSteps = tour.steps.filter(waitsForUser);
  const strict = waitingSteps.length > 0 || Object.values(features).some((enabled) => enabled);
  return { step, writePolicy: writePolicyOf(tour, allowWrites, testTenant), waitingSteps, strict };
}

export function useStepRunner(options: StepRunnerOptions): StepRunner {
  const [view, setView] = useState<StepView>(IDLE_VIEW);
  const [cursor, setCursor] = useState<Point | null>(null);
  const [ripple, setRipple] = useState<Point | null>(null);
  const [attempt, setAttempt] = useState(0);
  const nodeRef = useRef<Element | null>(null);
  const remembered = useRef<{ tourId: string; vars: TourVars }>({ tourId: '', vars: {} });
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const { active } = options;

  const refreshRect = useCallback(() => {
    const node = nodeRef.current;
    if (node?.isConnected === true) setView((current) => withRect(current, rectOf(node)));
  }, []);

  const varsOf = useCallback((): TourVars => ({ ...remembered.current.vars, ...optionsRef.current.vars }), []);

  useEffect(() => {
    nodeRef.current = null;
    if (active !== null && (active.step === 0 || remembered.current.tourId !== active.tourId)) remembered.current = { tourId: active.tourId, vars: {} };
    const latest = optionsRef.current;
    const rules = active === null ? null : rulesOf(latest, active);
    if (active === null || rules === null) {
      setView(IDLE_VIEW);
      setCursor(null);
      return undefined;
    }
    const { step, writePolicy } = rules;
    if (hasActed(active)) {
      setView(ACTED_VIEW);
      return undefined;
    }
    let cancelled = false;
    let settled = false;
    const isHeld = (): boolean => !cancelled && optionsRef.current.held;
    const mayGoOn = async (): Promise<boolean> => {
      await waitWhile(isHeld);
      return !cancelled;
    };
    const skip = async (): Promise<void> => {
      if (await mayGoOn()) optionsRef.current.onSkip();
    };
    let stall: ReturnType<typeof setTimeout>;
    const watchStall = (): void => {
      stall = setTimeout(() => {
        if (settled) return;
        if (isHeld()) watchStall();
        else setAttempt((count) => count + 1);
      }, stallMsOf(rules, latest.timing));
    };
    watchStall();
    setView(LOADING_VIEW);
    void runStep({
      step,
      mode: active.mode,
      vars: varsOf(),
      remembered: remembered.current.vars,
      hostVars: latest.vars,
      timing: latest.timing,
      writePolicy,
      currentRules: () => rulesOf(optionsRef.current, active),
      fetchFile: browserFetch,
      navigate: latest.navigate,
      getPathname: latest.getPathname,
      isCancelled: () => cancelled || !optionsRef.current.isCurrent(active),
      whileHeld: () => waitWhile(isHeld),
      moveCursor: cursorMover(latest.timing.cursorMs, setCursor, setRipple, mayGoOn),
      onActed: () => markActed(active),
      onRemember: (name, value) => {
        remembered.current = { tourId: active.tourId, vars: { ...remembered.current.vars, [name]: value } };
      },
      onTarget: (node) => {
        if (cancelled || active.mode !== TourMode.Auto || !latest.features.markBeforePressEnabled) return;
        nodeRef.current = node;
        setView({ phase: StepPhase.Loading, rect: rectOf(node), refusedName: '' });
      },
    }).then((outcome) => {
      settled = true;
      clearTimeout(stall);
      if (cancelled) return;
      if (skipsInAuto(outcome, active.mode, step)) void skip();
      else applyOutcome(outcome, nodeRef, setView, () => void skip());
    });
    return () => {
      cancelled = true;
      clearTimeout(stall);
    };
  }, [active, attempt, varsOf]);

  return { view, cursor, ripple, nodeRef, refreshRect, varsOf };
}
