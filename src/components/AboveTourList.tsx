import type { ReactElement, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Platform } from 'react-native';
import { LAYER_Z } from '../constants';

const ABOVE_THE_LIST = { position: 'fixed', zIndex: LAYER_Z + 7 } as const;

/** Puts the notices of the app above the open tour list, which covers the page. */
export function AboveTourList({ children }: { children?: ReactNode }): ReactElement | null {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return null;
  return createPortal(<div data-tour-overlay="" style={ABOVE_THE_LIST}>{children}</div>, document.body);
}
