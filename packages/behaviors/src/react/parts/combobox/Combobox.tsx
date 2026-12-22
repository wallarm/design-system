import { type ReactElement, type ReactNode, useId } from 'react';
import { markText } from '../../../collections/listboxSearch';
import {
  type ComboboxApi,
  type ComboboxOptions,
  type ComboboxState,
  combobox,
} from '../../../primitives/combobox/comboboxPrimitive';
import { createParts, type PartSpec, type Parts, type PartsRoot } from '../../createParts';
import { useLayerParent } from '../../LayerParentContext';

type ComboboxSlots = (typeof combobox)['config']['slots'];

/**
 * Each part's element; a `{ as, slot }` keeps a styled component's own `data-slot`.
 * @experimental
 */
export type ComboboxElements = { [K in keyof ComboboxSlots]: PartSpec };

/** @experimental */
export type ComboboxParts<E extends ComboboxElements> = Parts<ComboboxOptions, E, ComboboxSlots> &
  PartsRoot<ComboboxState, ComboboxApi>;

type Inner = (props: Record<string, unknown>) => ReactElement;

/**
 * Combobox parts on the kernel `combobox` primitive. A `Group` without an `id` gets one of its own
 * (`useId`), which its items and its `GroupLabel` take.
 * @experimental
 */
/*! @__NO_SIDE_EFFECTS__ */ export function createComboboxParts<E extends ComboboxElements>(
  elements: E,
): ComboboxParts<E> {
  const parts = createParts(combobox, elements);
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
  return Object.assign({}, parts, { Group, ItemText, Content }) as unknown as ComboboxParts<E>;
}

const parts = createComboboxParts({
  root: 'div',
  label: 'label',
  control: 'div',
  input: 'input',
  trigger: 'button',
  clear: 'button',
  content: 'div',
  list: 'div',
  item: 'div',
  'item-indicator': 'span',
  'item-text': 'span',
  'item-icon': 'span',
  'value-icon': 'span',
  'select-all': 'div',
  group: 'div',
  'group-label': 'div',
  separator: 'div',
  empty: 'div',
  status: 'div',
  create: 'div',
  value: 'span',
  'form-input': 'input',
  'value-input': 'input',
  chips: 'div',
  chip: 'div',
  'chip-remove': 'button',
  'chips-overflow': 'span',
});

/**
 * Unstyled Combobox parts on the behaviors kernel; published from `./react` as `Combobox<Part>`.
 * Put `Content` in a `Portal` when it must leave the root's box. With `multiple`, render a `Chip`
 * (with a `ChipRemove` named by `aria-label`) per value inside `Chips`, around the `Input`; a
 * `ChipsOverflow` with `text` there collapses the chips that don't fit into "+N more".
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
  ItemIndicator,
  ItemText,
  ItemIcon,
  ValueIcon,
  SelectAll,
  Group,
  GroupLabel,
  Separator,
  Empty,
  Status,
  Create,
  Value,
  FormInput,
  ValueInput,
  Chips,
  Chip,
  ChipRemove,
  ChipsOverflow,
} = parts;
/**
 * `select(state, api)` of the enclosing Combobox Root (e.g. its `value` or `query`).
 * @experimental
 */
export const useComboboxState = parts.useRoot;
