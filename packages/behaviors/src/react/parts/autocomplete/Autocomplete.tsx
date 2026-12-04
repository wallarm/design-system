import { type ReactElement, useId } from 'react';
import {
  type AutocompleteApi,
  type AutocompleteOptions,
  type AutocompleteState,
  autocomplete,
} from '../../../primitives/autocomplete/autocompletePrimitive';
import { createParts, type PartSpec, type Parts, type PartsRoot } from '../../createParts';

type AutocompleteSlots = (typeof autocomplete)['config']['slots'];

/**
 * Each part's element; a `{ as, slot }` keeps a styled component's own `data-slot`.
 * @experimental
 */
export type AutocompleteElements = { [K in keyof AutocompleteSlots]: PartSpec };

/** @experimental */
export type AutocompleteParts<E extends AutocompleteElements> = Parts<
  AutocompleteOptions,
  E,
  AutocompleteSlots
> &
  PartsRoot<AutocompleteState, AutocompleteApi>;

type Inner = (props: Record<string, unknown>) => ReactElement;

/**
 * Autocomplete parts on the kernel `autocomplete` primitive. A `Group` without an `id` gets one of
 * its own (`useId`), which its items and its `GroupLabel` take.
 * @experimental
 */
export function createAutocompleteParts<E extends AutocompleteElements>(
  elements: E,
): AutocompleteParts<E> {
  const parts = createParts(autocomplete, elements);
  const GroupPart = parts.Group as unknown as Inner;
  function Group(props: Record<string, unknown> & { id?: string }) {
    const own = useId();
    return <GroupPart {...props} id={props.id ?? own} />;
  }
  Group.displayName = parts.Group.displayName;
  return Object.assign({}, parts, { Group }) as unknown as AutocompleteParts<E>;
}

const parts = createAutocompleteParts({
  root: 'div',
  label: 'label',
  input: 'input',
  trigger: 'button',
  clear: 'button',
  content: 'div',
  list: 'div',
  item: 'div',
  group: 'div',
  'group-label': 'div',
  separator: 'div',
  empty: 'div',
  status: 'div',
});

/**
 * Unstyled Autocomplete parts on the behaviors kernel; published from `./react` as
 * `Autocomplete<Part>`. Put `Content` in a `Portal` when it must leave the root's box.
 * @experimental
 */
export const {
  Root,
  Label,
  Input,
  Trigger,
  Clear,
  Content,
  List,
  Item,
  Group,
  GroupLabel,
  Separator,
  Empty,
  Status,
} = parts;
/**
 * `select(state, api)` of the enclosing Autocomplete Root (e.g. its `value` or `open`).
 * @experimental
 */
export const useAutocompleteState = parts.useRoot;
