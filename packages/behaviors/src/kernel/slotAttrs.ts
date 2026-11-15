import { DEV } from './dev';
import type { Attrs, Focus, SlotDefinition, SlotView } from './types';

/** Attributes that name an element or hint how to type in it: the author's value replaces the slot's. */
export const AUTHOR_OWNED: readonly string[] = [
  'aria-label',
  'aria-labelledby',
  'aria-description',
  'title',
  'autocomplete',
  'autocapitalize',
  'autocorrect',
  'spellcheck',
  'inputmode',
  'enterkeyhint',
];

const FOCUSABLE_ROLES = new Set([
  'tab',
  'option',
  'menuitem',
  'menuitemradio',
  'menuitemcheckbox',
  'treeitem',
  'radio',
  'gridcell',
  'button',
  'link',
  'switch',
  'checkbox',
  'slider',
  'spinbutton',
  'combobox',
  'textbox',
]);

function checkSlot(label: string, focus: Focus | undefined, own: Attrs, role: unknown) {
  const fail = (message: string) => {
    throw new Error(`[behaviors] ${label}: ${message}`);
  };
  if ('data-slot' in own) fail('attrs may not set data-slot; the kernel produces it.');
  for (const name in own) {
    if (name === 'data-testid' || name.startsWith('data-analytics-'))
      fail(`attrs may not set ${name}.`);
  }
  if (typeof role === 'string' && FOCUSABLE_ROLES.has(role) && focus === undefined) {
    fail(`role "${role}" is focusable, so the slot must declare focus.`);
  }
}

/** The slot's attributes: `data-slot`, the declared role over `attrs().role`, minus author-owned attrs in `given`. */
export function slotAttrs<S, A>(
  name: string,
  slot: string,
  def: SlotDefinition<S, A>,
  state: S,
  view: SlotView<A>,
  given: Record<string, unknown>,
): Attrs {
  const own = def.attrs?.(state, view) ?? {};
  const role = def.role ?? own.role;
  if (DEV) checkSlot(`${name}-${slot}`, def.focus, own, role);
  const result: Attrs = { 'data-slot': slot === 'root' ? name : `${name}-${slot}`, ...own };
  if (role !== undefined) result.role = role;
  for (const attr of AUTHOR_OWNED) {
    if (given[attr] !== undefined) delete result[attr];
  }
  return result;
}
