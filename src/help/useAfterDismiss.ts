import { useCallback, useRef } from 'react';

import { Platform } from 'react-native';

export interface AfterDismiss {
  schedule: (action: () => void) => void;
  onDismiss: () => void;
}

/** Runs an action once the modal is gone on web, so the modal's focus restore cannot pull focus off what the action opened. */
export function useAfterDismiss(): AfterDismiss {
  const pending = useRef<(() => void) | null>(null);
  const schedule = useCallback((action: () => void): void => {
    if (Platform.OS === 'web') pending.current = action;
    else action();
  }, []);
  const onDismiss = useCallback((): void => {
    const action = pending.current;
    pending.current = null;
    action?.();
  }, []);
  return { schedule, onDismiss };
}
