import { useEffect, useState } from 'react';

import { Platform } from 'react-native';

import { followLayout } from '../dom/followLayout';
import type { HelpRect } from './helpOnboardingTypes';

function measure(testId: string | undefined): HelpRect | null {
  if (Platform.OS !== 'web' || testId === undefined || typeof document === 'undefined') return null;
  const node = document.querySelector(`[data-testid="${testId}"]`);
  if (node === null) return null;
  const box = node.getBoundingClientRect();
  if (box.width === 0 && box.height === 0) return null;
  return { x: box.left, y: box.top, width: box.width, height: box.height };
}

function sameBox(a: HelpRect | null, b: HelpRect | null): boolean {
  return a === b || (a !== null && b !== null && a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height);
}

/** The viewport box of the element whose data-testid is testId; null on native, when absent or hidden. */
export function useTargetRect(testId: string | undefined): HelpRect | null {
  const [rect, setRect] = useState<HelpRect | null>(() => measure(testId));
  useEffect(() => {
    setRect(measure(testId));
    if (testId === undefined || Platform.OS !== 'web') return undefined;
    return followLayout(() => {
      const next = measure(testId);
      setRect((current) => (sameBox(current, next) ? current : next));
    });
  }, [testId]);
  return rect;
}
