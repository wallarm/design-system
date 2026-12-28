// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// A part's attributes, public state and presence, read without a DOM, for a
// focused rendering assertion. Ours: our kernel has no part objects, so each
// reader takes the instance, the slot and the part's props, where upstream's
// takes `instance.part(slot, props)`, and renders the slot from its definition
// the way `mount` does, from the state with the options over it.
import { type Instance, readState } from '../kernel/definePrimitive';
import { slotId } from '../kernel/ids';
import { slotAttrs } from '../kernel/slotAttrs';
import type { Attrs, SlotView } from '../kernel/types';

function read<O, S, A>(instance: Instance<O, S, A>, slot: string, props: Record<string, unknown>) {
  const { primitive } = instance;
  const def = primitive.config.slots[slot];
  if (!def) throw new Error(`${primitive.name} has no ${slot} slot.`);
  const options = instance.options();
  const state = readState(primitive, instance.store.get(), options);
  // React keys a part by its `value` or `id` prop.
  const own = slot === 'root' ? undefined : (props.value ?? props.id);
  const view: SlotView<A> = {
    id: (name, key) => slotId(instance.id, options, name, key),
    // oxlint-disable-next-line typescript/no-base-to-string -- keyed as `createParts` keys it: React's String() of the prop
    key: own === undefined ? undefined : String(own),
    props,
    api: instance.api,
  };
  return { primitive, def, state, view };
}

/**
 * The HTML attributes a part renders, read without a DOM: `data-slot`, its role and its `attrs`.
 * Props are the part's, like an item's `value`.
 *
 * @example
 * const instance = disclosure.create({ defaultOpen: true }, 'more')
 * expect(partAttrs(instance, 'trigger')).toMatchObject({ 'aria-expanded': true })
 *
 * @experimental
 */
function partAttrs<O, S, A>(
  instance: Instance<O, S, A>,
  slot: string,
  props: Record<string, unknown> = {},
): Attrs {
  const { primitive, def, state, view } = read(instance, slot, props);
  return slotAttrs(primitive.name, slot, def, state, view, {});
}

/**
 * The public state a part hands its render function and state-based class names, read without a
 * DOM; `{}` for a slot that declares none.
 * @experimental
 */
function partState<O, S, A>(
  instance: Instance<O, S, A>,
  slot: string,
  props: Record<string, unknown> = {},
): unknown {
  const { def, state, view } = read(instance, slot, props);
  return def.state ? def.state(state, view) : {};
}

/**
 * Whether a part's element should exist, read without a DOM.
 * @experimental
 */
function partPresent<O, S, A>(
  instance: Instance<O, S, A>,
  slot: string,
  props: Record<string, unknown> = {},
): boolean {
  const { def, state, view } = read(instance, slot, props);
  return def.present?.(state, view) !== false;
}

export { partAttrs, partPresent, partState };
