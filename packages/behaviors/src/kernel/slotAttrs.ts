import { DEV, type DevCode, devError } from '#dev';

import { FOCUSABLE_ROLES } from './roles';
import type { Attrs, SlotDefinition, SlotView } from './types';

/**
 * Attributes that name or describe an element or hint how to type in it: the author's value
 * replaces the slot's, like a translated one.
 */
export const AUTHOR_OWNED: readonly string[] = [
  'aria-label',
  'aria-labelledby',
  'aria-description',
  'aria-roledescription',
  'aria-valuetext',
  'title',
  'autocomplete',
  'autocapitalize',
  'autocorrect',
  'spellcheck',
  'inputmode',
  'enterkeyhint',
];

const FOCUSABLE: ReadonlySet<string> = new Set(FOCUSABLE_ROLES);

function checkSlot(label: string, focus: unknown, own: Attrs, role: unknown) {
  const fail = (code: DevCode, message: string) => {
    throw devError(code, `[behaviors] ${label}: ${message}`);
  };
  if ('data-slot' in own) fail('WDS-B023', 'attrs may not set data-slot; the kernel produces it.');
  for (const name in own) {
    if (name === 'data-testid' || name.startsWith('data-analytics-')) {
      fail('WDS-B023', `attrs may not set ${name}.`);
    }
  }
  if (typeof role === 'string' && FOCUSABLE.has(role) && focus === undefined) {
    fail('WDS-B025', `role "${role}" is focusable, so the slot must declare focus.`);
  }
}

/** A part's `data-slot`: the primitive's name, then the slot's in kebab case. @internal */
export const slotName = (name: string, slot: string) =>
  slot === 'root'
    ? name
    : `${name}-${slot.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)}`;

/**
 * The slot's attributes: `data-slot` (`dataSlot`, else `name-slot`), the declared role over
 * `attrs().role`, minus author-owned attrs in `given`.
 */
export function slotAttrs<S, A>(
  name: string,
  slot: string,
  def: SlotDefinition<S, A>,
  state: S,
  view: SlotView<A>,
  given: Record<string, unknown>,
  dataSlot?: string,
): Attrs {
  const own = def.attrs?.(state, view) ?? {};
  const role = def.role ?? own.role;
  if (DEV) checkSlot(`${name}-${slot}`, def.focus, own, role);
  const result: Attrs = {
    'data-slot': dataSlot ?? slotName(name, slot),
    ...own,
  };
  if (role !== undefined) result.role = role;
  for (const attr of AUTHOR_OWNED) {
    if (given[attr] !== undefined) delete result[attr];
  }
  return result;
}
