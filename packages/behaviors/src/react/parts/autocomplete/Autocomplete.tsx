import { type ReactElement, type ReactNode, useId } from 'react';
import { markText } from '../../../collections/listboxSearch';
import {
  type AutocompleteApi,
  type AutocompleteOptions,
  type AutocompleteState,
  autocomplete,
} from '../../../primitives/autocomplete/autocompletePrimitive';
import { createParts, type PartSpec, type Parts, type PartsRoot } from '../../createParts';
import { useLayerParent } from '../../LayerParentContext';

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
/*! @__NO_SIDE_EFFECTS__ */ export function createAutocompleteParts<E extends AutocompleteElements>(
  elements: E,
): AutocompleteParts<E> {
  const parts = createParts(autocomplete, elements);
  const GroupPart = parts.Group as unknown as Inner;
  function Group(props: Record<string, unknown> & { id?: string }) {
    const own = useId();
    return <GroupPart {...props} id={props.id ?? own} />;
  }
  Group.displayName = parts.Group.displayName;
  const ItemTextPart = parts.ItemText as unknown as Inner;
  // The item's text with what the input's text matched in `<mark>`: its string content is marked
  // here, in render; other content renders as it is.
  function ItemText(props: Record<string, unknown> & { children?: ReactNode }) {
    const { children, ...rest } = props;
    const text = typeof children === 'string' ? children : undefined;
    const marked = parts.useRoot((_state, api) =>
      text === undefined ? undefined : markText(api, text),
    );
    return (
      <ItemTextPart {...rest} text={text}>
        {marked
          ? marked.segments.map((segment, index) =>
              segment.match ? (
                // biome-ignore lint/suspicious/noArrayIndexKey: segments are positional and never reorder
                <mark key={index} data-matched=''>
                  {segment.text}
                </mark>
              ) : (
                segment.text
              ),
            )
          : children}
      </ItemTextPart>
    );
  }
  ItemText.displayName = parts.ItemText.displayName;
  const ContentPart = parts.Content as unknown as Inner;
  // Nests its layer in the overlay it renders in, like a popover around the field.
  function Content(props: Record<string, unknown>) {
    const parentLayer = useLayerParent();
    return <ContentPart {...props} parentLayer={parentLayer} />;
  }
  Content.displayName = parts.Content.displayName;
  return Object.assign({}, parts, { Group, ItemText, Content }) as unknown as AutocompleteParts<E>;
}

const parts = createAutocompleteParts({
  root: 'div',
  label: 'label',
  control: 'div',
  input: 'input',
  trigger: 'button',
  clear: 'button',
  content: 'div',
  list: 'div',
  item: 'div',
  'item-text': 'span',
  'item-icon': 'span',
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
  Control,
  Input,
  Trigger,
  Clear,
  Content,
  List,
  Item,
  ItemText,
  ItemIcon,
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
