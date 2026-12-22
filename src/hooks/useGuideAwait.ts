import { useEffect, useState } from 'react';
import type { MutableRefObject } from 'react';
import { StepAction } from '../enums/StepAction';
import { StepPhase } from '../enums/StepPhase';
import { TourMode } from '../enums/TourMode';
import type { ActiveTour } from '../types';

export interface GuideAwaitOptions {
  active: ActiveTour | null;
  phase: StepPhase;
  action: StepAction | null;
  nodeRef: MutableRefObject<Element | null>;
  next: () => void;
  delayMs: number;
}

export function isUserAction(action: StepAction | null): boolean {
  return action === StepAction.Click || action === StepAction.Upload || action === StepAction.Select;
}

function happenedIn(nodeRef: MutableRefObject<Element | null>, event: Event): boolean {
  const node = nodeRef.current;
  return node !== null && event.target instanceof Node && node.contains(event.target);
}

/** In Guide me, waits for the user to do the step's click, upload or pick; a click advances; returns true while Next stays blocked. */
export function useGuideAwait({ active, phase, action, nodeRef, next, delayMs }: GuideAwaitOptions): boolean {
  const [doneStep, setDoneStep] = useState<ActiveTour | null>(null);
  const awaits = active !== null && active.mode === TourMode.Guide && phase === StepPhase.Ready && isUserAction(action);
  useEffect(() => {
    if (!awaits) return undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onClick = (event: MouseEvent): void => {
      if (action !== StepAction.Click || !happenedIn(nodeRef, event)) return;
      setDoneStep(active);
      timer = setTimeout(next, delayMs);
    };
    const onChange = (event: Event): void => {
      if (action !== StepAction.Click && happenedIn(nodeRef, event)) setDoneStep(active);
    };
    document.addEventListener('click', onClick, true);
    document.addEventListener('change', onChange, true);
    return () => {
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('change', onChange, true);
      if (timer !== undefined) clearTimeout(timer);
    };
  }, [awaits, active, action, nodeRef, next, delayMs]);
  return awaits && doneStep !== active;
}
