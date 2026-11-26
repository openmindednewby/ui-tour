import { WritePolicy } from '../enums/WritePolicy';
import type { Tour } from '../types';
import { normalise } from './text';

const WRITE_CONTROL = /^(save|submit|approve|reject|delete|reset|pay|send|publish)\b/i;
const PLAIN_SAVE = /^save$/i;
const RECIPE_WRITE = /^(save|submit|send|publish)( changes| draft)?$/i;
const DENIED_VERB = /\b(delete|remove|reset|pay|approve|reject|refund)\b/i;

/** True when a control's accessible name marks it as a write action the tour may not click under `policy`. */
export function isForbiddenWrite(name: string, policy: WritePolicy): boolean {
  const clean = normalise(name);
  if (!WRITE_CONTROL.test(clean)) return false;
  if (policy === WritePolicy.RecipeWrites) return DENIED_VERB.test(clean) || !RECIPE_WRITE.test(clean);
  return !(policy === WritePolicy.PlainSave && PLAIN_SAVE.test(clean));
}

/** True when a control's accessible name marks it as a write action the tour must never click. */
export function isForbiddenClick(name: string, allowSave: boolean): boolean {
  return isForbiddenWrite(name, allowSave ? WritePolicy.PlainSave : WritePolicy.None);
}

/** The write policy of a tour; `appAllowsWrites` is the provider's `allowWrites`, without it nothing is written. */
export function writePolicyOf(tour: Tour, appAllowsWrites: boolean): WritePolicy {
  if (!appAllowsWrites) return WritePolicy.None;
  if (tour.recipe === true && tour.allowWrites === true) return WritePolicy.RecipeWrites;
  return tour.allowSave === true ? WritePolicy.PlainSave : WritePolicy.None;
}
