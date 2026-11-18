import { type ComponentProps, createContext, useContext, useId } from 'react';
import type { ChangeDetails } from '../../kernel/types';
import { createParts } from '../../react/createParts';
import {
  type LayerParent,
  LayerParentContext,
  useLayerParent,
} from '../../react/LayerParentContext';
import { type MenuInternals, menu } from './menuPrimitive';

const parts = createParts(menu, {
  root: null,
  trigger: 'button',
  positioner: 'div',
  content: 'div',
  item: 'div',
  'checkbox-item': 'div',
  'radio-item': 'div',
  'item-indicator': 'div',
  'context-trigger': 'div',
  'trigger-item': 'div',
  'item-group': 'div',
  'item-group-label': 'div',
  separator: 'div',
});
const ItemGroupPart = parts.ItemGroup;
const ItemGroupLabelPart = parts.ItemGroupLabel;

/**
 * Unstyled Menu parts on the behaviors kernel; published from `./react` as `Menu<Part>` (see
 * `react/primitives.ts`). `Root` renders no element; put `Positioner` in a `Portal`.
 */
export const { Trigger, ContextTrigger, Positioner, Item, Separator } = parts;
/**
 * A submenu's opener, the first part inside a nested Root: a `menuitem` of the parent menu with
 * `aria-haspopup="menu"`. Hover opens it after 200 ms; ArrowRight, Enter and Space open it on the first item.
 */
export const TriggerItem = parts.TriggerItem;
/** `select(state, api)` of the enclosing menu Root (e.g. its `open` or `highlighted`). */
export const useMenuState = parts.useRoot;

export type ContentProps = Omit<ComponentProps<typeof parts.Content>, 'parentLayer'>;

const ownLayer = (_state: unknown, api: { layer: LayerParent }) => api.layer;
const ownApi = (_state: unknown, api: MenuInternals) => api;
const keeper = (_state: unknown, api: MenuInternals) => api.keep;

/** The menu whose Content is around a part: a Root inside it is that menu's submenu. */
export const MenuParentContext = createContext<MenuInternals | null>(null);

const RootPart = parts.Root;

/** The menu. Inside another menu's Content it is a submenu, opened by its TriggerItem. */
export function Root(props: ComponentProps<typeof RootPart>) {
  const parent = useContext(MenuParentContext);
  return <RootPart parent={parent} {...props} />;
}
Root.displayName = 'MenuRoot';

/** The menu. A popup opened from inside it, like a tooltip, nests in its layer. */
export function Content(props: ContentProps) {
  const parent = useLayerParent();
  const layer = parts.useRoot(ownLayer);
  const menu = parts.useRoot(ownApi) ?? null;
  return (
    <LayerParentContext value={layer ?? parent}>
      <MenuParentContext value={menu}>
        <parts.Content {...props} parentLayer={parent} />
      </MenuParentContext>
    </LayerParentContext>
  );
}
Content.displayName = 'MenuContent';

// The enclosing ItemGroup's key, which its ItemGroupLabel's id is built from.
const GroupKey = createContext<string | undefined>(undefined);

/** A `role="group"` of items, labelled by its ItemGroupLabel. */
export function ItemGroup(props: ComponentProps<typeof ItemGroupPart>) {
  const own = useId();
  const key = props.value ?? own;
  return (
    <GroupKey value={key}>
      <ItemGroupPart {...props} value={key} />
    </GroupKey>
  );
}
ItemGroup.displayName = 'MenuItemGroup';

/** The name of the enclosing ItemGroup. */
export function ItemGroupLabel(props: ComponentProps<typeof ItemGroupLabelPart>) {
  const key = useContext(GroupKey);
  return <ItemGroupLabelPart {...props} value={props.value ?? key} />;
}
ItemGroupLabel.displayName = 'MenuItemGroupLabel';

// The enclosing checkbox or radio item, for its ItemIndicator.
const Checked = createContext({ checked: false, item: '', disabled: false });
// The enclosing RadioItemGroup's value and setter.
const Radio = createContext<{ value: string | null; set(value: string): void } | null>(null);

type OptionPartProps = ComponentProps<typeof parts.CheckboxItem>;

export type CheckboxItemProps = Omit<OptionPartProps, 'checked' | 'onCheckedChange'> & {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
};

/**
 * A `menuitemcheckbox`; selecting it toggles `checked` and, by default, keeps the menu open.
 * Uncontrolled, its value lives in its own menu's store: in a submenu it is lost when the root
 * closes, since the submenu's Root unmounts with the root's content. Control `checked` there.
 */
export function CheckboxItem({
  checked,
  defaultChecked = false,
  onCheckedChange,
  ...props
}: CheckboxItemProps) {
  const key = `checkbox:${props.value}`;
  const kept = parts.useRoot(state => state.kept[key]);
  const keep = parts.useRoot(keeper);
  const value = checked ?? (typeof kept === 'boolean' ? kept : defaultChecked);
  const change = (next: boolean) => {
    if (checked === undefined) keep?.(key, next);
    onCheckedChange?.(next);
  };
  return (
    <Checked value={{ checked: value, item: props.value, disabled: Boolean(props.disabled) }}>
      <parts.CheckboxItem {...props} checked={value} onCheckedChange={change} />
    </Checked>
  );
}
CheckboxItem.displayName = 'MenuCheckboxItem';

// Outside the component: React Compiler bails out on object getters.
function selectDetails(): ChangeDetails<'item-select'> {
  let canceled = false;
  return {
    reason: 'item-select',
    cancel() {
      canceled = true;
    },
    get canceled() {
      return canceled;
    },
  };
}

export type RadioItemGroupProps = Omit<
  ComponentProps<typeof ItemGroupPart>,
  'value' | 'defaultValue'
> & {
  value?: string | null;
  defaultValue?: string | null;
  /** Called before the change; `details.cancel()` keeps the current value. */
  onValueChange?: (value: string, details: ChangeDetails<'item-select'>) => void;
};

/**
 * A `role="group"` of RadioItems, one of them checked. Uncontrolled, it needs `defaultValue` to
 * keep its value when the menu reopens: item values are unique in a menu, so the default names
 * the group across the content's remounts. In a submenu an uncontrolled value is lost when the
 * root closes, since the submenu's Root unmounts with the root's content; control `value` there.
 */
export function RadioItemGroup({
  value,
  defaultValue = null,
  onValueChange,
  ...props
}: RadioItemGroupProps) {
  // ponytail: with no defaultValue the key is a useId, which a remount renews; key by a group id if that bites.
  const own = useId();
  const key = `radio:${defaultValue ?? own}`;
  const kept = parts.useRoot(state => state.kept[key]);
  const keep = parts.useRoot(keeper);
  const current = value === undefined ? (typeof kept === 'string' ? kept : defaultValue) : value;
  const set = (next: string) => {
    if (next === current) return;
    const details = selectDetails();
    onValueChange?.(next, details);
    if (!details.canceled && value === undefined) keep?.(key, next);
  };
  return (
    <Radio value={{ value: current, set }}>
      <ItemGroup {...props} />
    </Radio>
  );
}
RadioItemGroup.displayName = 'MenuRadioItemGroup';

export type RadioItemProps = Omit<
  ComponentProps<typeof parts.RadioItem>,
  'checked' | 'onCheckedChange'
>;

/** A `menuitemradio`, checked while its group's value is its own; keeps the menu open by default. */
export function RadioItem(props: RadioItemProps) {
  const group = useContext(Radio);
  const checked = group?.value === props.value;
  const check = () => group?.set(props.value);
  return (
    <Checked value={{ checked, item: props.value, disabled: Boolean(props.disabled) }}>
      <parts.RadioItem {...props} checked={checked} onCheckedChange={check} />
    </Checked>
  );
}
RadioItem.displayName = 'MenuRadioItem';

/** Shown only while its checkbox or radio item is checked (`hidden` otherwise, as Ark's). */
export function ItemIndicator(
  props: Omit<ComponentProps<typeof parts.ItemIndicator>, 'checked' | 'item' | 'disabled'>,
) {
  return <parts.ItemIndicator {...props} {...useContext(Checked)} />;
}
ItemIndicator.displayName = 'MenuItemIndicator';
