import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { onCaptionAway } from '../dom/captionAway';
import { placeClear } from '../dom/placeClear';
import { placeCaption } from '../dom/placement';
import type { CaptionSpot } from '../dom/placement';
import type { TargetRect } from '../types';

const START: CaptionSpot = { left: 12, top: 12 };

export interface CaptionPlacement {
  ref: RefObject<HTMLDivElement | null>;
  position: CaptionSpot;
}

function samePosition(a: CaptionSpot, b: CaptionSpot): boolean {
  return a.left === b.left && a.top === b.top && a.maxHeight === b.maxHeight;
}

function naturalHeight(node: HTMLElement): number {
  return Math.max(node.offsetHeight, node.scrollHeight + node.offsetHeight - node.clientHeight);
}

/** Keeps the caption beside its target and inside the viewport; `clear` also keeps it off the target. */
export function useCaptionPosition(rect: TargetRect | null, stepIndex: number, clear = false): CaptionPlacement {
  const ref = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<CaptionSpot>(START);
  const [away, setAway] = useState(false);
  useLayoutEffect(() => {
    setAway(false);
    return onCaptionAway(() => setAway(true));
  }, [stepIndex]);
  const keepsClear = clear || away;
  const place = useCallback(() => {
    const node = ref.current;
    if (node === null) return;
    const viewport = { width: window.innerWidth, height: window.innerHeight };
    const next = keepsClear
      ? placeClear(rect, { width: node.offsetWidth, height: naturalHeight(node) }, viewport)
      : placeCaption(rect, { width: node.offsetWidth, height: node.offsetHeight }, viewport);
    setPosition((current) => (samePosition(current, next) ? current : next));
  }, [rect, keepsClear]);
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
