import { useEffect, useState } from 'react';

import { Platform } from 'react-native';

import type { HelpRect } from './helpOnboardingTypes';

function measure(testId: string | undefined): HelpRect | null {
  if (Platform.OS !== 'web' || testId === undefined || typeof document === 'undefined') return null;
  const node = document.querySelector(`[data-testid="${testId}"]`);
  if (node === null) return null;
  const box = node.getBoundingClientRect();
  if (box.width === 0 && box.height === 0) return null;
  return { x: box.left, y: box.top, width: box.width, height: box.height };
}

/** The viewport box of the element whose data-testid is testId; null on native, when absent or hidden. */
export function useTargetRect(testId: string | undefined): HelpRect | null {
  const [rect, setRect] = useState<HelpRect | null>(() => measure(testId));
  useEffect(() => {
    setRect(measure(testId));
    if (typeof window === 'undefined') return undefined;
    const update = (): void => setRect(measure(testId));
    window.addEventListener('resize', update);
    return (): void => window.removeEventListener('resize', update);
  }, [testId]);
  return rect;
}
