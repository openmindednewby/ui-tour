import { useEffect, useRef } from 'react';
import { isPersonEvent } from '../dom/isPersonEvent';
import { isInCaption, modalAround, openModal, tourTabStop } from '../dom/tabStops';

function isPlainTab(event: KeyboardEvent): boolean {
  return event.key === 'Tab' && !event.altKey && !event.ctrlKey && !event.metaKey;
}

function sendBlur(from: HTMLElement, to: EventTarget): void {
  from.dispatchEvent(new FocusEvent('blur', { relatedTarget: to }));
  from.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: to }));
}

/** Makes the caption part of the Tab round of an open modal dialog, unseen by the dialog's own focus trap. */
export function useModalFocus(enabled: boolean): void {
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;
  const leftRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    let lostInCaption = false;
    const onKey = (event: KeyboardEvent): void => {
      if (!enabledRef.current || !isPlainTab(event) || !isPersonEvent(event)) return;
      const stop = tourTabStop(document.activeElement, event.shiftKey, lostInCaption);
      stop?.focus();
      if (stop === null || document.activeElement !== stop) return;
      event.preventDefault();
      event.stopPropagation();
    };
    const onFocus = (event: FocusEvent): void => {
      if (!(event.target instanceof Element)) return;
      lostInCaption = isInCaption(event.target);
      if (lostInCaption && enabledRef.current && openModal() !== null) {
        event.stopPropagation();
        return;
      }
      const left = leftRef.current;
      leftRef.current = null;
      if (left !== null && left !== event.target && left.isConnected) sendBlur(left, event.target);
    };
    const onBlur = (event: FocusEvent): void => {
      if (!enabledRef.current || !(event.target instanceof HTMLElement)) return;
      if (!isInCaption(event.relatedTarget) || modalAround(event.target) === null) return;
      event.stopPropagation();
      leftRef.current = event.target;
    };
    window.addEventListener('keydown', onKey, true);
    ['focus', 'focusin'].forEach((type) => window.addEventListener(type, onFocus as EventListener, true));
    ['blur', 'focusout'].forEach((type) => window.addEventListener(type, onBlur as EventListener, true));
    return () => {
      window.removeEventListener('keydown', onKey, true);
      ['focus', 'focusin'].forEach((type) => window.removeEventListener(type, onFocus as EventListener, true));
      ['blur', 'focusout'].forEach((type) => window.removeEventListener(type, onBlur as EventListener, true));
    };
  }, []);
  useEffect(() => {
    const hasNoFocus = document.activeElement === null || document.activeElement === document.body;
    if (!enabled && hasNoFocus && leftRef.current?.isConnected === true) leftRef.current.focus();
  }, [enabled]);
}
