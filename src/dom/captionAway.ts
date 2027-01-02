import type { TargetRect } from '../types';

type AwayListener = (target?: TargetRect) => void;

const listeners = new Set<AwayListener>();

/** Calls `listener` each time the engine finds the tour's own layer over the target it must press; returns the unsubscribe. */
export function onCaptionAway(listener: AwayListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Asks the caption to move off `target`. */
export function askCaptionAway(target?: TargetRect): void {
  listeners.forEach((listener) => listener(target));
}
