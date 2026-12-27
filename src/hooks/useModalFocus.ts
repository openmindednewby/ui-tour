import { useEffect, useRef } from 'react';
import { isPersonEvent } from '../dom/isPersonEvent';
import { forgetLeftControl, holdBlur, leftControl, tellLeftControl } from '../dom/leftControl';
import { isInCaption, isInTour, modalAround, openModal, tourTabStop } from '../dom/tabStops';
import { isFocusVisit } from '../dom/tourFocus';

interface FocusWatch {
  enabled: boolean;
  lostInCaption: boolean;
  pressesCaption: boolean;
}

function onTab(watch: FocusWatch, event: KeyboardEvent): void {
  const isPlainTab = event.key === 'Tab' && !event.altKey && !event.ctrlKey && !event.metaKey;
  if (!watch.enabled || !isPlainTab || !isPersonEvent(event)) return;
  const stop = tourTabStop(document.activeElement, event.shiftKey, watch.lostInCaption);
  stop?.focus();
  if (stop === null || document.activeElement !== stop) return;
  event.preventDefault();
  event.stopPropagation();
}

function onFocus(watch: FocusWatch, event: FocusEvent): void {
  if (!(event.target instanceof Element)) return;
  watch.lostInCaption = isInCaption(event.target);
  if (watch.lostInCaption && watch.enabled && openModal() !== null) event.stopPropagation();
  if (isInTour(event.target) || isFocusVisit()) return;
  tellLeftControl(event.target);
  forgetLeftControl();
}

function onBlur(watch: FocusWatch, event: FocusEvent): void {
  if (!watch.enabled || !(event.target instanceof HTMLElement)) return;
  const goesNowhere = !(event.relatedTarget instanceof Element);
  if (isInCaption(event.target)) return;
  if (isFocusVisit()) {
    event.stopPropagation();
    return;
  }
  const goesToCaption = isInCaption(event.relatedTarget) || (goesNowhere && watch.pressesCaption);
  if (!goesToCaption || modalAround(event.target) === null) return;
  event.stopPropagation();
  watch.lostInCaption = true;
  holdBlur(event.target);
}

function onPress(watch: FocusWatch, event: Event): void {
  if (event.type === 'pointerdown') watch.pressesCaption = isInCaption(event.target);
  if (isPersonEvent(event) && !isInTour(event.target)) tellLeftControl(event.target);
}

/** Makes the caption part of the Tab round of an open modal dialog, unseen by the dialog's own focus trap. */
export function useModalFocus(isRunning: boolean, pickerOpen: boolean): void {
  const watch = useRef<FocusWatch>({ enabled: false, lostInCaption: false, pressesCaption: false });
  watch.current.enabled = isRunning && !pickerOpen;
  useEffect(() => {
    const state = watch.current;
    const listeners: Array<{ types: string[]; listen: (event: Event) => void }> = [
      { types: ['keydown'], listen: (event) => onTab(state, event as KeyboardEvent) },
      { types: ['focus', 'focusin'], listen: (event) => onFocus(state, event as FocusEvent) },
      { types: ['blur', 'focusout'], listen: (event) => onBlur(state, event as FocusEvent) },
      { types: ['pointerdown', 'click'], listen: (event) => onPress(state, event) },
      { types: ['pointerup', 'pointercancel'], listen: () => { state.pressesCaption = false; } },
    ];
    listeners.forEach(({ types, listen }) => types.forEach((type) => window.addEventListener(type, listen, true)));
    return () => listeners.forEach(({ types, listen }) => types.forEach((type) => window.removeEventListener(type, listen, true)));
  }, []);
  useEffect(() => {
    if (isRunning) return;
    tellLeftControl(null);
    const hasNoFocus = document.activeElement === null || document.activeElement === document.body;
    if (hasNoFocus) leftControl()?.focus();
    forgetLeftControl();
  }, [isRunning]);
}
