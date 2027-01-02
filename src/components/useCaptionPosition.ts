import { useLayoutEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { onCaptionAway } from '../dom/captionAway';
import { placeClear } from '../dom/placeClear';
import type { CaptionSpot, Size } from '../dom/placement';
import type { TargetRect } from '../types';

const START: CaptionSpot = { left: 12, top: 12 };

export interface CaptionPlacement {
  ref: RefObject<HTMLDivElement | null>;
  position: CaptionSpot;
}

interface AwayAsk {
  step: number;
  target: TargetRect | null;
  count: number;
}

function samePosition(a: CaptionSpot, b: CaptionSpot): boolean {
  return a.left === b.left && a.top === b.top && a.maxHeight === b.maxHeight;
}

function naturalHeight(node: HTMLElement): number {
  return Math.max(node.offsetHeight, node.scrollHeight + node.offsetHeight - node.clientHeight);
}

function viewportNow(): Size {
  return { width: window.innerWidth, height: window.innerHeight };
}

/** Places the caption once per step beside its target, never on it; again only when the window or caption resizes or the engine asks it off the target. */
export function useCaptionPosition(rect: TargetRect | null, stepIndex: number): CaptionPlacement {
  const ref = useRef<HTMLDivElement>(null);
  const placedFor = useRef('');
  const [position, setPosition] = useState<CaptionSpot>(START);
  const [away, setAway] = useState<AwayAsk>({ step: -1, target: null, count: 0 });
  const [viewport, setViewport] = useState<Size>(viewportNow);
  const [grown, setGrown] = useState(0);
  useLayoutEffect(() => onCaptionAway((target) => setAway((current) => ({ step: stepIndex, target: target ?? null, count: current.count + 1 }))), [stepIndex]);
  useLayoutEffect(() => {
    const onResize = (): void => setViewport(viewportNow());
    const node = ref.current;
    const observer = typeof ResizeObserver === 'undefined' || node === null ? null : new ResizeObserver(() => setGrown(naturalHeight(node)));
    if (node !== null) observer?.observe(node);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      observer?.disconnect();
    };
  }, [stepIndex]);
  const ask = away.step === stepIndex ? away : null;
  const key = [stepIndex, rect === null ? 'none' : 'target', ask?.count ?? 0, viewport.width, viewport.height, grown].join('|');
  useLayoutEffect(() => {
    const node = ref.current;
    if (node === null || placedFor.current === key) return;
    placedFor.current = key;
    const next = placeClear(ask?.target ?? rect, { width: node.offsetWidth, height: naturalHeight(node) }, viewport);
    setPosition((current) => (samePosition(current, next) ? current : next));
  }, [key, ask?.target, rect, viewport]);
  return { ref, position };
}
