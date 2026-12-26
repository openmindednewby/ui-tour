import { modalAround } from './tabStops';

let left: HTMLElement | null = null;
let isUntold = false;

/** Tells `from` that the focus went on to `to`. */
export function sendBlur(from: Element, to: EventTarget | null): void {
  from.dispatchEvent(new FocusEvent('blur', { relatedTarget: to }));
  from.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: to }));
}

/** Remembers the dialog control the person left for the caption; it is told later. */
export function holdBlur(control: HTMLElement): void {
  left = control;
  isUntold = true;
}

/** Tells the left control that `to` is used next, so a field that saves on blur saves; true when it was told now. */
export function tellLeftControl(to: EventTarget | null): boolean {
  if (left === null || !isUntold) return false;
  isUntold = false;
  if (!left.isConnected) return false;
  sendBlur(left, to instanceof Node && !left.contains(to) ? to : modalAround(left));
  return true;
}

export function leftControl(): HTMLElement | null {
  return left?.isConnected === true ? left : null;
}

export function forgetLeftControl(): void {
  left = null;
  isUntold = false;
}
