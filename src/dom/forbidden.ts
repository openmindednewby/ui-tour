import { WritePolicy } from '../enums/WritePolicy';
import type { Tour } from '../types';
import { normalise } from './text';

const BEFORE_FIRST_WORD = /^[^\p{L}\p{N}]+/u;
const WRITE_CONTROL = /^(save|submit|approve|reject|delete|reset|pay|send|publish)\b/i;
const PLAIN_SAVE = /^save(( this| the| my)? (search|view|filter|query))?$/i;
const RECIPE_WRITE = /^(save|submit|send|publish)( changes| draft)?$/i;
const DENIED_VERB = /\b(delete|remove|reset|pay|approve|reject|refund)\b/i;
const TEST_TENANT_DENIED = /\b(delete|remove|reset|pay|refund|publish)\b/i;
const CLEANUP_PRESS = /^(delete|remove)( this| the)?( \w+)?$/i;

/** True when a control's accessible name marks it as a write action the tour may not click under `policy`; a `cleanup` step may delete on a test tenant. */
export function isForbiddenWrite(name: string, policy: WritePolicy, cleanup = false): boolean {
  const clean = normalise(name).replace(BEFORE_FIRST_WORD, '');
  if (!WRITE_CONTROL.test(clean)) return false;
  if (policy === WritePolicy.TestTenantActions) return !(cleanup && CLEANUP_PRESS.test(clean)) && TEST_TENANT_DENIED.test(clean);
  if (policy === WritePolicy.RecipeWrites) return DENIED_VERB.test(clean) || !RECIPE_WRITE.test(clean);
  return !(policy === WritePolicy.PlainSave && PLAIN_SAVE.test(clean));
}

/** True when a control's accessible name marks it as a write action the tour must never click. */
export function isForbiddenClick(name: string, allowSave: boolean): boolean {
  return isForbiddenWrite(name, allowSave ? WritePolicy.PlainSave : WritePolicy.None);
}

/** The write policy of a tour; without `appAllowsWrites` nothing is written, with `testTenant` an allowSave tour may also decide; a tour that creates and cleans up writes only on a test tenant. */
export function writePolicyOf(tour: Tour, appAllowsWrites: boolean, testTenant = false): WritePolicy {
  if (!appAllowsWrites) return WritePolicy.None;
  if (testTenant && tour.allowSave === true) return WritePolicy.TestTenantActions;
  if (tour.steps.some((step) => step.creates === true)) return WritePolicy.None;
  if (tour.recipe === true && tour.allowWrites === true) return WritePolicy.RecipeWrites;
  return tour.allowSave === true ? WritePolicy.PlainSave : WritePolicy.None;
}
