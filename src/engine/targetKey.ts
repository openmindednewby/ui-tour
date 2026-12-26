import type { StepTarget } from '../types';

/** What two steps share when they can mean the same element; `nth` is left out, since lists change. */
export function targetKey(target: StepTarget): string {
  return typeof target === 'string' ? target : [target.role, String(target.name), target.within].join('|');
}
