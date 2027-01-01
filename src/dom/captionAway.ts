const listeners = new Set<() => void>();

/** Calls `listener` each time the engine finds the tour's own layer over the point it must press; returns the unsubscribe. */
export function onCaptionAway(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Asks the caption to move off the target. */
export function askCaptionAway(): void {
  listeners.forEach((listener) => listener());
}
