import type { ReactElement, Ref } from 'react';
import { useButtonPointer } from '../hooks/useButtonPointer';
import type { TourTheme } from '../types';
import { DISABLED_OPACITY } from '../constants';
import { buttonStyle } from './styles';

export interface TourButtonProps {
  label: string;
  onPress: () => void;
  theme: TourTheme;
  testID: string;
  primary?: boolean;
  disabled?: boolean;
  buttonRef?: Ref<HTMLButtonElement>;
}

export function TourButton({ label, onPress, theme, testID, primary = false, disabled = false, buttonRef }: TourButtonProps): ReactElement {
  const { pointer, pointerProps } = useButtonPointer();
  return (
    <button
      type="button"
      ref={buttonRef}
      data-testid={testID}
      aria-label={label}
      disabled={disabled}
      aria-disabled={disabled}
      style={disabled ? { ...buttonStyle(theme, primary), opacity: DISABLED_OPACITY, cursor: 'not-allowed' } : buttonStyle(theme, primary, pointer)}
      {...pointerProps}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onPress();
      }}
    >
      {label}
    </button>
  );
}
