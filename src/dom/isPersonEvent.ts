/** True for an event the browser made from real input; events sent by the tour or by a script are not trusted. */
export function isPersonEvent(event: Event): boolean {
  return event.isTrusted;
}
