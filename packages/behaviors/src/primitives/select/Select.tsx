import { type ComponentProps, createContext, useContext, useId } from 'react';
import { createParts } from '../../react/createParts';
import {
  type LayerParent,
  LayerParentContext,
  useLayerParent,
} from '../../react/LayerParentContext';
import { type SelectInternals, type SelectState, select } from './selectPrimitive';

const parts = createParts(select, {
  root: null,
  trigger: 'button',
  positioner: 'div',
  content: 'div',
  item: 'div',
  'item-text': 'span',
  'item-indicator': 'div',
  'item-group': 'div',
  'item-group-label': 'div',
  'value-text': 'span',
  'clear-trigger': 'button',
  'hidden-select': 'select',
  'apply-trigger': 'button',
  'cancel-trigger': 'button',
});
const ItemPart = parts.Item;
const ItemGroupPart = parts.ItemGroup;
const ItemGroupLabelPart = parts.ItemGroupLabel;

/**
 * Unstyled Select parts on the behaviors kernel; published from `./react` as `Select<Part>` (see
 * `react/primitives.ts`). `Root` renders no element; put `Positioner` in a `Portal`.
 */
export const { Root, Trigger, Positioner, ClearTrigger } = parts;
/** Commits the draft and closes; rendering one turns apply mode on (picks edit a draft). */
export const ApplyTrigger = parts.ApplyTrigger;
/** Drops the draft and closes. */
export const CancelTrigger = parts.CancelTrigger;
/** `select(state, api)` of the enclosing select Root (e.g. its `value` or `open`). */
export const useSelectState = parts.useRoot;

export type ContentProps = Omit<ComponentProps<typeof parts.Content>, 'parentLayer'>;

const ownLayer = (_state: unknown, api: { layer: LayerParent }) => api.layer;

/** The listbox. A popup opened from inside it, like a tooltip, nests in its layer. */
export function Content(props: ContentProps) {
  const parent = useLayerParent();
  const layer = parts.useRoot(ownLayer);
  return (
    <LayerParentContext value={layer ?? parent}>
      <parts.Content {...props} parentLayer={parent} />
    </LayerParentContext>
  );
}
Content.displayName = 'SelectContent';

// The enclosing option, for its ItemText and ItemIndicator.
const ItemContext = createContext({ item: '', disabled: false });

/** A `role="option"`; a click or Enter picks it. */
export function Item(props: ComponentProps<typeof ItemPart>) {
  return (
    <ItemContext value={{ item: props.value, disabled: Boolean(props.disabled) }}>
      <ItemPart {...props} />
    </ItemContext>
  );
}
Item.displayName = 'SelectItem';

type ItemPartProps<P> = Omit<P, 'item' | 'disabled'>;

/** The option's label, with its option's `data-state`, `data-highlighted` and `data-disabled`. */
export function ItemText(props: ItemPartProps<ComponentProps<typeof parts.ItemText>>) {
  return <parts.ItemText {...props} {...useContext(ItemContext)} />;
}
ItemText.displayName = 'SelectItemText';

/** Shown only while its option is selected (`hidden` otherwise, as Ark's). */
export function ItemIndicator(props: ItemPartProps<ComponentProps<typeof parts.ItemIndicator>>) {
  return <parts.ItemIndicator {...props} {...useContext(ItemContext)} />;
}
ItemIndicator.displayName = 'SelectItemIndicator';

// The enclosing ItemGroup's key, which its ItemGroupLabel's id is built from.
const GroupKey = createContext<string | undefined>(undefined);

/** A `role="group"` of options, labelled by its ItemGroupLabel while one is mounted. */
export function ItemGroup(props: ComponentProps<typeof ItemGroupPart>) {
  const own = useId();
  const key = props.value ?? own;
  return (
    <GroupKey value={key}>
      <ItemGroupPart {...props} value={key} />
    </GroupKey>
  );
}
ItemGroup.displayName = 'SelectItemGroup';

/** The name of the enclosing ItemGroup. */
export function ItemGroupLabel(props: ComponentProps<typeof ItemGroupLabelPart>) {
  const key = useContext(GroupKey);
  return <ItemGroupLabelPart {...props} value={props.value ?? key} />;
}
ItemGroupLabel.displayName = 'SelectItemGroupLabel';

const selectedLeaves = (state: SelectState, api: SelectInternals) => api.leaves(state.value);
// UI SDK `formatLabels` without `maxLabels`, which is DS Select's (Zag `stringifyItems`) text.
const formatLabels = (labels: string[]) => labels.join(', ');

/** The selected items' labels (`formatValue`), else `placeholder`; children replace both, as Ark's. */
export function ValueText({ children, ...props }: ComponentProps<typeof parts.ValueText>) {
  const leaves = parts.useRoot(selectedLeaves) ?? [];
  const format = props.formatValue ?? formatLabels;
  const text = leaves.length ? format(leaves.map(leaf => leaf.label)) : props.placeholder;
  return <parts.ValueText {...props}>{children ?? text}</parts.ValueText>;
}
ValueText.displayName = 'SelectValueText';

// Selected by default, so a form reset keeps it selected: every option here is a selected value.
const markSelected = (el: HTMLOptionElement | null) => {
  if (el) el.defaultSelected = true;
};

/**
 * The form value: a visually hidden `<select>` with one selected option per selected value, or an
 * empty option while there is none (Ark's), which a single select sends as `name=`.
 */
export function HiddenSelect(props: Omit<ComponentProps<typeof parts.HiddenSelect>, 'children'>) {
  const leaves = parts.useRoot(selectedLeaves) ?? [];
  return (
    <parts.HiddenSelect {...props}>
      {leaves.length ? null : <option value='' />}
      {leaves.map(leaf => (
        <option key={leaf.value} value={leaf.value} ref={markSelected}>
          {leaf.label}
        </option>
      ))}
    </parts.HiddenSelect>
  );
}
HiddenSelect.displayName = 'SelectHiddenSelect';
