import { useEffect, useState } from 'react';
import { isTextEntry, usesKey } from '../dom/keyTargets';
import { isFocusedByTour } from '../dom/tourFocus';

const FOCUS_CHANGES = ['focusin', 'focusout', 'input', 'pointerdown'] as const;

function isSpaceFree(fieldKeys: boolean): boolean {
  const focused = document.activeElement;
  if (fieldKeys && isTextEntry(focused)) return false;
  return isFocusedByTour(focused) || !usesKey(focused, ' ');
}

/** True while Space pauses the tour, because nothing that uses the key itself has the focus. */
export function useSpaceIsFree(fieldKeys: boolean): boolean {
  const [isFree, setIsFree] = useState(true);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const look = (): void => {
      clearTimeout(timer);
      timer = setTimeout(() => setIsFree(isSpaceFree(fieldKeys)), 0);
    };
    look();
    FOCUS_CHANGES.forEach((type) => window.addEventListener(type, look, true));
    return () => {
      clearTimeout(timer);
      FOCUS_CHANGES.forEach((type) => window.removeEventListener(type, look, true));
    };
  }, [fieldKeys]);
  return isFree;
}
