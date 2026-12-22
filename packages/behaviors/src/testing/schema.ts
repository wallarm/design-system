// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Reading a primitive's schema the way renderers do: a prop's kind, where a
// prop left out comes from, and a slot's props from markup attributes. Ours:
// a slot's props are its `props` list, with `specs` for the ones declared with
// a kind; one declared `true` has no kind, so its attribute reads as what it
// looks like (a bare or "true"/"false" attribute a boolean, else a string).
import type { Primitive } from '../kernel/definePrimitive';
import type { PropKind, PropSpec, SlotDefinition } from '../kernel/types';

/** A slot prop's declaration: a kind, or `true` for one declared without. */
type SlotPropSpec = PropSpec | true;

/** Each slot's props by name, as the slot declares them. */
function slotSchema<O, S, A>(
  primitive: Primitive<O, S, A, unknown>,
): Record<string, Record<string, SlotPropSpec>> {
  const slots = primitive.config.slots as Record<string, SlotDefinition<unknown, unknown>>;
  return Object.fromEntries(
    Object.entries(slots).map(([slot, def]) => [
      slot,
      Object.fromEntries((def.props ?? []).map(name => [name, def.props?.specs?.[name] ?? true])),
    ]),
  );
}

const kindOf = (spec: SlotPropSpec): PropKind | undefined =>
  spec === true ? undefined : typeof spec === 'object' ? spec.kind : spec;

// `"group.id"` names the parent slot and its prop; `"item"` leaves the prop to the prop's own name.
function fromOf(spec: SlotPropSpec, key: string) {
  if (typeof spec !== 'object') {
    return undefined;
  }
  const [slot = '', prop = key] = spec.from.split('.');
  return { slot, prop };
}

// Parses a slot prop's attribute by its kind. `"value"` props read JSON, so
// markup can pass an array or an object. A list splits on commas or spaces.
function parseProp(spec: SlotPropSpec, attribute: string) {
  const kind = kindOf(spec);
  if (kind === 'boolean' || (kind === undefined && /^(|true|false)$/.test(attribute))) {
    return attribute !== 'false';
  }
  if (kind === 'number') {
    return Number(attribute);
  }
  if (kind === 'list') {
    return attribute.split(/[\s,]+/).filter(Boolean);
  }
  if (kind === 'value') {
    try {
      return JSON.parse(attribute) as unknown;
    } catch {
      return attribute;
    }
  }
  return attribute;
}

const camel = (name: string) => name.replace(/-(\w)/g, (_, char: string) => char.toUpperCase());

/**
 * A slot's props from its markup attributes, parsed by the slot's schema,
 * with those left out taken from the parts around it (`around`, by slot) or
 * made unique (`makeId`). Other attributes stay on the element, and `as`
 * names its tag.
 */
function slotProps(
  own: Record<string, SlotPropSpec>,
  attributes: [name: string, value: string][],
  around: Record<string, Record<string, unknown>>,
  makeId: () => string,
) {
  const props: Record<string, unknown> = {};
  const extra: [name: string, value: string][] = [];
  let as: string | undefined;
  for (const [name, value] of attributes) {
    const key = camel(name);
    const spec = own[key];
    if (name === 'as') {
      as = value;
    } else if (spec !== undefined) {
      props[key] = parseProp(spec, value);
    } else {
      extra.push([name, value]);
    }
  }
  for (const [key, spec] of Object.entries(own)) {
    const from = fromOf(spec, key);
    if (from) {
      props[key] ??= around[from.slot]?.[from.prop];
    }
    if (kindOf(spec) === 'id') {
      props[key] ??= makeId();
    }
  }
  return { props, extra, as };
}

// The tag a part renders, unless the markup names one with `as`: a button for
// a slot whose attributes make it one, a link for one with an `href`, and so on.
function tagOf(rendered: Record<string, unknown>) {
  if (rendered.type === 'button' || rendered.type === 'submit') {
    return 'button';
  }
  if (rendered.href !== undefined) {
    return 'a';
  }
  if (rendered.htmlFor !== undefined || rendered.for !== undefined) {
    return 'label';
  }
  if (typeof rendered.type === 'string') {
    return 'input';
  }
  return 'div';
}

export { camel, fromOf, type SlotPropSpec, slotProps, slotSchema, tagOf };
