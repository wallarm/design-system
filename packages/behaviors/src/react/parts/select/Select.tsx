import {
  type ComponentProps,
  createContext,
  type SubmitEvent,
  Fragment,
  type ReactNode,
  useContext,
  useId,
} from 'react';

import type { OpenLevel } from '../../../primitives/select/selectLevels';
import {
  type SelectInternals,
  type SelectState,
  select,
} from '../../../primitives/select/selectPrimitive';
import { createParts } from '../../createParts';
import { type LayerParent, LayerParentContext, useLayerParent } from '../../LayerParentContext';

const parts = createParts(select, {
  root: null,
  control: 'div',
  trigger: 'button',
  positioner: 'div',
  content: 'div',
  list: 'div',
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
  level: 'div',
  'content-level': 'div',
  'retry-trigger': 'button',
  separator: 'div',
  'item-icon': 'span',
  'value-icon': 'span',
  'select-all': 'div',
  empty: 'div',
  status: 'div',
});
const ItemPart = parts.Item;
const ItemGroupPart = parts.ItemGroup;
const ItemGroupLabelPart = parts.ItemGroupLabel;

/**
 * Unstyled Select parts on the behaviors kernel; published from `./react` as `Select<Part>` (see
 * `react/primitives.ts`). `Root` renders no element; put `Positioner` in a `Portal`.
 * @stable
 */
export const { Root, Trigger, Positioner, ClearTrigger } = parts;
/**
 * The box around the Trigger and the ClearTrigger, with the trigger's `data-state`,
 * `data-disabled` and `data-invalid` (Ark's `Control`).
 * @experimental
 */
export const Control = parts.Control;
/**
 * `Separator` (`role="none"`, hidden from screen readers: a listbox holds only options and
 * groups); `ItemIcon` (an option's icon, hidden from screen readers, remembered for the trigger);
 * `ValueIcon` (a copy of the selected option's icon, while one option is selected and has one);
 * `Empty` (a polite live region, `data-empty` while the list has no enabled option) and `Status`
 * (a polite live region for loading and the count; while one is rendered the count isn't
 * announced).
 * @experimental
 */
export const { Separator, ItemIcon, ValueIcon, Empty, Status } = parts;

const SelectAllPart = parts.SelectAll;
/**
 * Multiple only: an option that selects every enabled option of its list (the Level it's in, or the
 * top list), or unselects them once they all are; `aria-checked` and `data-checked` /
 * `data-indeterminate` / `data-unchecked` read like a checkbox's.
 * @experimental
 */
export function SelectAll(props: Omit<ComponentProps<typeof SelectAllPart>, 'level'>) {
  const level = useContext(LevelContext);
  return <SelectAllPart {...props} level={level} />;
}
SelectAll.displayName = 'SelectSelectAll';

/**
 * Commits the draft and closes; rendering one turns apply mode on (picks edit a draft).
 * @stable
 */
export const ApplyTrigger = parts.ApplyTrigger;
/**
 * Drops the draft and closes.
 * @stable
 */
export const CancelTrigger = parts.CancelTrigger;
const ContentLevelPart = parts.ContentLevel;
// The enclosing ContentLevel's content node, which its ContentForm commits.
const ContentLevelKey = createContext<string | undefined>(undefined);

/**
 * A content node's level, `role="dialog"`: arbitrary content (fields, a calendar) that owns its keys
 * but Escape, and commits through a ContentForm or `commitContent` (R76-R79).
 * @stable
 */
export function ContentLevel(props: ComponentProps<typeof ContentLevelPart>) {
  return (
    <ContentLevelKey value={props.parent}>
      <ContentLevelPart {...props} />
    </ContentLevelKey>
  );
}
ContentLevel.displayName = 'SelectContentLevel';

/** @experimental */
export type ContentFormProps = Omit<ComponentProps<'form'>, 'onSubmit'> & {
  /** The custom value a submit commits, from the form's fields. */
  toValue: (data: FormData) => unknown;
};

const selectApi = (_state: SelectState, api: SelectInternals) => api;

/**
 * A `<form>` inside a ContentLevel: its submit (Enter in a field or a submit button) commits
 * `toValue(formData)` as the custom value of the level's node, through `commitContent`.
 * @experimental
 */
export function ContentForm({ toValue, ...props }: ContentFormProps) {
  const key = useContext(ContentLevelKey);
  const api = parts.useRoot(selectApi);
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (key !== undefined) {
      api?.commitContent(key, toValue(new FormData(event.currentTarget)), event.nativeEvent);
    }
  };
  return <form data-slot='select-content-form' {...props} onSubmit={handleSubmit} />;
}
ContentForm.displayName = 'SelectContentForm';
/**
 * Loads the failed level of branch `parent` again.
 * @stable
 */
export const RetryTrigger = parts.RetryTrigger;
/**
 * `select(state, api)` of the enclosing select Root (e.g. its `value` or `open`).
 * @stable
 */
export const useSelectState = parts.useRoot;

/** @experimental */
export type ContentProps = Omit<ComponentProps<typeof parts.Content>, 'parentLayer'>;

const ownLayer = (_state: unknown, api: { layer: LayerParent }) => api.layer;

/**
 * The popup: the listbox (`role="tree"` with Levels) until a List renders inside it, then only the
 * surface around it. A popup opened from inside it, like a tooltip, nests in its layer.
 * @stable
 */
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

/**
 * The listbox (`role="tree"` with Levels) inside a Content that holds more than options: a search
 * field, a footer, a ContentLevel stay outside it. It takes the focus and `aria-activedescendant`;
 * a Level rendered outside it (another panel) joins its tree through `aria-owns`.
 * @stable
 */
export const List = parts.List;

// The enclosing option, for its ItemText and ItemIndicator.
const ItemContext = createContext<{ item: string; disabled: boolean; level?: string | null }>({
  item: '',
  disabled: false,
});
// The enclosing Level's parent; `undefined` outside levels (flat options, search results).
const LevelContext = createContext<string | null | undefined>(undefined);

/**
 * A `role="option"` (a `treeitem` with `aria-level` in a Level); a click or Enter picks it.
 * @stable
 */
export function Item(props: Omit<ComponentProps<typeof ItemPart>, 'level'>) {
  const level = useContext(LevelContext);
  return (
    <ItemContext value={{ item: props.value, disabled: Boolean(props.disabled), level }}>
      <ItemPart {...props} level={level} />
    </ItemContext>
  );
}
Item.displayName = 'SelectItem';

type ItemPartProps<P> = Omit<P, 'item' | 'disabled' | 'level'>;

/**
 * The option's label, with its option's `data-state`, `data-highlighted` and `data-disabled`.
 * @stable
 */
export function ItemText(props: ItemPartProps<ComponentProps<typeof parts.ItemText>>) {
  return <parts.ItemText {...props} {...useContext(ItemContext)} />;
}
ItemText.displayName = 'SelectItemText';

/**
 * Shown only while its option is selected (`hidden` otherwise, as Ark's).
 * @stable
 */
export function ItemIndicator(props: ItemPartProps<ComponentProps<typeof parts.ItemIndicator>>) {
  return <parts.ItemIndicator {...props} {...useContext(ItemContext)} />;
}
ItemIndicator.displayName = 'SelectItemIndicator';

/**
 * One level of a cascade, a `role="group"` of the tree: the top one (`parent` null) or a branch's
 * items, which carry `aria-level`.
 * @stable
 */
export function Level(props: ComponentProps<typeof parts.Level>) {
  return (
    <LevelContext value={props.parent}>
      <parts.Level {...props} />
    </LevelContext>
  );
}
Level.displayName = 'SelectLevel';

const openLevels = (state: SelectState, api: SelectInternals) =>
  api.levels(state.highlighted, state.levelClosed);
/**
 * The levels to render: the top one, then one per branch on the highlighted path; a `content` one
 * for a highlighted content node, rendered as a ContentLevel.
 * @stable
 */
export const useSelectLevels = () => parts.useRoot(openLevels) ?? { levels: [] };

/** @experimental */
export interface LevelsProps {
  /** Renders one open level (`parent`, `kind`, `items`, `status`): a Level, a ContentLevel, a RetryTrigger or nothing. */
  children: (level: OpenLevel) => ReactNode;
}

/**
 * The open levels of the enclosing Root, as `useSelectLevels` lists them: renders no element, its
 * function child once per level, in order (the top one first).
 * @experimental
 */
export function Levels({ children }: LevelsProps) {
  return useSelectLevels().levels.map(level => (
    <Fragment key={level.parent ?? ''}>{children(level)}</Fragment>
  ));
}
Levels.displayName = 'SelectLevels';

// The enclosing ItemGroup's key, which its ItemGroupLabel's id is built from.
const GroupKey = createContext<string | undefined>(undefined);

/**
 * A `role="group"` of options, labelled by its ItemGroupLabel while one is mounted.
 * @stable
 */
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

/**
 * The name of the enclosing ItemGroup.
 * @stable
 */
export function ItemGroupLabel(props: ComponentProps<typeof ItemGroupLabelPart>) {
  const key = useContext(GroupKey);
  return <ItemGroupLabelPart {...props} value={props.value ?? key} />;
}
ItemGroupLabel.displayName = 'SelectItemGroupLabel';

const selectedLeaves = (state: SelectState, api: SelectInternals) => api.leaves(state.value);
// UI SDK `formatLabels` without `maxLabels`, which is DS Select's (Zag `stringifyItems`) text.
const formatLabels = (labels: string[]) => labels.join(', ');

/**
 * The selected items' labels (`formatValue`), else `placeholder`; children replace both, as Ark's.
 * @stable
 */
export function ValueText({ children, ...props }: ComponentProps<typeof parts.ValueText>) {
  const leaves = parts.useRoot(selectedLeaves) ?? [];
  const format = props.formatValue ?? formatLabels;
  const text = leaves.length ? format(leaves.map(leaf => leaf.label)) : props.placeholder;
  return <parts.ValueText {...props}>{children ?? text}</parts.ValueText>;
}
ValueText.displayName = 'SelectValueText';

const isMultiple = (state: SelectState) => state.multiple;

// Selected by default, so a form reset keeps it selected: every option here is a selected value.
// Selected now too: React resets the options' selectedness when `multiple` flips, before refs.
const markSelected = (el: HTMLOptionElement | null) => {
  if (!el) return;
  el.defaultSelected = true;
  el.selected = true;
};

/**
 * The form value: a visually hidden `<select>` with one selected option per selected value, or an
 * empty option while there is none (Ark's), which a single select sends as `name=`.
 * @stable
 */
export function HiddenSelect(props: Omit<ComponentProps<typeof parts.HiddenSelect>, 'children'>) {
  const leaves = parts.useRoot(selectedLeaves) ?? [];
  const multiple = parts.useRoot(isMultiple);
  return (
    <parts.HiddenSelect {...props}>
      {leaves.length ? null : (
        // oxlint-disable-next-line jsx-a11y/control-has-associated-label -- the empty option of a hidden form select, never shown or announced
        <option value='' />
      )}
      {leaves.map(leaf => (
        // Keyed by `multiple` too: toggling it renders new options, which `markSelected` marks
        // again (a single select keeps one selected option only).
        <option key={`${multiple}:${leaf.value}`} value={leaf.value} ref={markSelected}>
          {leaf.label}
        </option>
      ))}
    </parts.HiddenSelect>
  );
}
HiddenSelect.displayName = 'SelectHiddenSelect';
