import { useMemo, useState } from 'react';
import type { PointerEvent } from 'react';
import type { ButtonPointer } from '../components/styles';

const TOUCH = 'touch';

export interface ButtonPointerProps {
  onPointerEnter: (event: PointerEvent) => void;
  onPointerLeave: () => void;
  onPointerDown: () => void;
  onPointerUp: () => void;
  onPointerCancel: () => void;
}

/** Whether a button is hovered and pressed; a touch never counts as hover, so no hover fill stays after a tap. */
export function useButtonPointer(): { pointer: ButtonPointer; pointerProps: ButtonPointerProps } {
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);
  const pointerProps = useMemo<ButtonPointerProps>(() => ({
    onPointerEnter: (event) => setHovered(event.pointerType !== TOUCH),
    onPointerLeave: () => { setHovered(false); setPressed(false); },
    onPointerDown: () => setPressed(true),
    onPointerUp: () => setPressed(false),
    onPointerCancel: () => setPressed(false),
  }), []);
  return { pointer: { hovered, pressed }, pointerProps };
}
