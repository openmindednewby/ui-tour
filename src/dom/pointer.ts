import type { Point, TargetRect } from '../types';
import { isCursorOn } from './cursorGate';
import { sendBlur } from './leftControl';
import { isKeyboardOnCaption, modalAround } from './tabStops';
import { focusByTour, holdFocus } from './tourFocus';
import { typeKeys } from './typeKeys';

export function rectOf(node: Element): TargetRect {
  const rect = node.getBoundingClientRect();
  return { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
}

export function centreOf(node: Element): Point {
  const rect = node.getBoundingClientRect();
  return { x: Math.round(rect.left + rect.width / 2), y: Math.round(rect.top + rect.height / 2) };
}

export function isPointIn(node: Element, { x, y }: Point): boolean {
  const { left, top, width, height } = rectOf(node);
  return x >= left && x <= left + width && y >= top && y <= top + height;
}

const CHECKABLE_TYPES = new Set(['checkbox', 'radio']);

function isTextField(node: Element): node is HTMLInputElement | HTMLTextAreaElement {
  return (node instanceof HTMLInputElement && !CHECKABLE_TYPES.has(node.type)) || node instanceof HTMLTextAreaElement;
}

function pointerEvent(type: string, init: PointerEventInit): MouseEvent {
  return typeof window.PointerEvent === 'function' ? new window.PointerEvent(type, init) : new MouseEvent(type, init);
}

function leaveUnfocused(node: Element): void {
  if (node.isConnected && document.activeElement !== node) sendBlur(node, modalAround(node));
}

/** Sends the events of one click once the cursor is on `node`, asking `mayGoOn` before each; false when it said no or the cursor is elsewhere. */
export function dispatchClick(node: Element, point: Point, mayGoOn: () => boolean = () => true): boolean {
  if (!isCursorOn(node)) return false;
  const isField = isTextField(node);
  if (isField && focusByTour(node)) return true;
  const init: PointerEventInit = { bubbles: true, cancelable: true, view: window, clientX: point.x, clientY: point.y, button: 0, pointerId: 1, pointerType: 'mouse', isPrimary: true };
  const events = [pointerEvent('pointerdown', init), new MouseEvent('mousedown', init), pointerEvent('pointerup', init), new MouseEvent('mouseup', init), new MouseEvent('click', init)];
  const isDone = events.every((event) => {
    if (!node.isConnected) return true;
    if (!mayGoOn()) return false;
    node.dispatchEvent(event);
    return true;
  });
  if (isField) leaveUnfocused(node);
  return isDone;
}

function handBack(node: Element, giveBack: () => boolean): void {
  let isLeft = false;
  const onBlur = (): void => {
    isLeft = true;
  };
  node.addEventListener('blur', onBlur);
  const isGiven = giveBack();
  node.removeEventListener('blur', onBlur);
  if (isGiven && !isLeft && node.isConnected) sendBlur(node, modalAround(node));
}

/** Types `value` as key presses once the cursor is on the field, asking `mayGoOn` before each; false when it said no. */
export async function typeValue(node: Element, value: string, typeMs: number, mayGoOn: () => boolean): Promise<boolean> {
  if (!isTextField(node)) return true;
  if (!mayGoOn() || !isCursorOn(node)) return false;
  const giveBack = isKeyboardOnCaption() ? holdFocus(node) : null;
  const tookFocus = giveBack === null && focusByTour(node);
  const isDone = await typeKeys(node, value, typeMs, mayGoOn);
  if (giveBack !== null) handBack(node, giveBack);
  else if (!tookFocus) leaveUnfocused(node);
  return isDone;
}
