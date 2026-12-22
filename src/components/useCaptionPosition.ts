import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { placeCaption } from '../dom/placement';
import type { Position } from '../dom/placement';
import type { TargetRect } from '../types';

const START: Position = { left: 12, top: 12 };

export interface CaptionPlacement {
  ref: RefObject<HTMLDivElement | null>;
  position: Position;
}

function samePosition(a: Position, b: Position): boolean {
  return a.left === b.left && a.top === b.top;
}

/** Keeps the caption beside its target and inside the viewport as the caption, target or window changes. */
export function useCaptionPosition(rect: TargetRect | null, stepIndex: number): CaptionPlacement {
  const ref = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<Position>(START);
  const place = useCallback(() => {
    const node = ref.current;
    if (node === null) return;
    const next = placeCaption(rect, { width: node.offsetWidth, height: node.offsetHeight }, { width: window.innerWidth, height: window.innerHeight });
    setPosition((current) => (samePosition(current, next) ? current : next));
  }, [rect]);
  useLayoutEffect(() => {
    place();
  }, [place, stepIndex]);
  useLayoutEffect(() => {
    const node = ref.current;
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    const observer = typeof ResizeObserver === 'undefined' || node === null ? null : new ResizeObserver(place);
    if (node !== null) observer?.observe(node);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
      observer?.disconnect();
    };
  }, [place, stepIndex]);
  return { ref, position };
}
