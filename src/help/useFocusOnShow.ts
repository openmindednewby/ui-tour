import { useEffect, useRef, type RefObject } from 'react';

import type { View } from 'react-native';

/** A ref whose element takes focus whenever shown is true and key changes. */
export function useFocusOnShow(shown: boolean, key: unknown = null): RefObject<View | null> {
  const ref = useRef<View | null>(null);
  useEffect(() => {
    if (shown) ref.current?.focus();
  }, [shown, key]);
  return ref;
}
