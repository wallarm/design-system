// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// `ListItems` is packages/react/src/list-items.tsx, `MenuItems` the `MenuItems` of
// packages/react/src/menu.tsx. Ours (R329): both take the parts to render with and check the data
// first (a bad entry renders nothing, DEV warns WDS-B006 once per array); values are strings, so
// they key themselves (no `keyOf`); `keywords` is dropped (no item slot takes it); `Separator` and
// `Positioner` are optional; `destructive` and other looks go through `itemProps`; controlled
// checkboxes and radio groups report through `onCheckedChange` and `onValueChange`.
import { type JSXElementConstructor, type ReactNode, useEffect } from 'react';
import { DEV, devWarn } from '#dev';
import {
  cleanListData,
  cleanMenuData,
  type ListData,
  type ListItemData,
  type MenuData,
} from '../collections/listData';

/** A part `ListItems` or `MenuItems` renders with: any component. @experimental */
export type ListPart = JSXElementConstructor<never>;
type Loose = JSXElementConstructor<Record<string, unknown>>;

/** The parts a list renders its data with. @experimental */
export interface ListParts {
  Item: ListPart;
  Group: ListPart;
  GroupLabel: ListPart;
  /** Absent, a separator entry renders nothing. */
  Separator?: ListPart;
}

/** The parts a menu renders its data with: `Root`, `TriggerItem`, `Positioner` and `Content` build submenus. @experimental */
export interface MenuParts extends ListParts {
  CheckboxItem: ListPart;
  RadioGroup: ListPart;
  RadioItem: ListPart;
  TriggerItem: ListPart;
  Root: ListPart;
  /** Wraps a submenu's `Content` when given. */
  Positioner?: ListPart;
  Content: ListPart;
}

// Arrays already warned for, so StrictMode's second effect run and re-renders stay quiet.
const warned = new WeakSet<object>();

function useWarnProblems(items: unknown, problems: string[]) {
  useEffect(() => {
    if (!DEV || problems.length === 0 || typeof items !== 'object' || items === null) return;
    if (warned.has(items)) return;
    warned.add(items);
    devWarn(
      'WDS-B006',
      `List data has entries that can't render, left out: ${problems.join('; ')}`,
    );
  }, [items, problems]);
}

/** Props for a data item's part, e.g. a recipe's `className`. @experimental */
export type ListItemProps = (entry: ListItemData | string) => Record<string, unknown>;

function renderList(items: ListData, parts: ListParts, itemProps?: ListItemProps): ReactNode[] {
  const Item = parts.Item as Loose;
  const Group = parts.Group as Loose;
  const GroupLabel = parts.GroupLabel as Loose;
  const Separator = parts.Separator as Loose | undefined;
  return items.map((entry, index) => {
    if (typeof entry === 'string') {
      return (
        <Item {...itemProps?.(entry)} key={entry} value={entry}>
          {entry}
        </Item>
      );
    }
    if ('type' in entry && entry.type === 'separator') {
      // biome-ignore lint/suspicious/noArrayIndexKey: separators, groups and submenus have no value; upstream keys them by place
      return Separator ? <Separator key={`separator-${index}`} /> : null;
    }
    if ('type' in entry && entry.type === 'group') {
      return (
        <Group key={`group-${entry.label ?? index}`}>
          {entry.label && <GroupLabel>{entry.label}</GroupLabel>}
          {renderList(entry.items, parts, itemProps)}
        </Group>
      );
    }
    const item = entry as ListItemData;
    const { value, label, disabled } = item;
    return (
      <Item {...itemProps?.(item)} key={value} value={value} disabled={disabled}>
        {label}
      </Item>
    );
  });
}

/**
 * Renders a list's data with its parts: an option per item, groups with their labels, and
 * separators. Keyed by each item's value, and each group by its label, so a filtered list keeps
 * its options. Bad entries (see `listDataProblems`) render nothing; DEV warns `WDS-B006`.
 * @experimental
 */
export function ListItems({
  items,
  parts,
  itemProps,
}: {
  items: ListData;
  parts: ListParts;
  itemProps?: ListItemProps;
}): ReactNode {
  const clean = cleanListData(items);
  useWarnProblems(items, clean.problems);
  return renderList(clean.items, parts, itemProps);
}

/** @experimental */
export interface MenuItemsProps {
  items: MenuData;
  parts: MenuParts;
  /** Props for an entry's item, checkbox item or submenu trigger, e.g. a look for `destructive`. */
  itemProps?: (entry: MenuData[number]) => Record<string, unknown>;
  /** A checkbox entry was toggled; pair with its `checked`. */
  onCheckedChange?: (value: string, checked: boolean) => void;
  /** A radio group's value changed; pair with its `value`. `name` is the group's. */
  onValueChange?: (name: string, value: string) => void;
}

function renderMenu(items: MenuData, props: MenuItemsProps): ReactNode[] {
  const { parts, itemProps, onCheckedChange, onValueChange } = props;
  const Item = parts.Item as Loose;
  const Group = parts.Group as Loose;
  const GroupLabel = parts.GroupLabel as Loose;
  const Separator = parts.Separator as Loose | undefined;
  const CheckboxItem = parts.CheckboxItem as Loose;
  const RadioGroup = parts.RadioGroup as Loose;
  const RadioItem = parts.RadioItem as Loose;
  const Root = parts.Root as Loose;
  const TriggerItem = parts.TriggerItem as Loose;
  const Positioner = parts.Positioner as Loose | undefined;
  const Content = parts.Content as Loose;
  return items.map((entry, index) => {
    const item = typeof entry === 'string' ? { value: entry, label: entry } : entry;
    const look = itemProps?.(entry);
    switch (item.type) {
      case undefined:
      case 'item':
        return (
          <Item
            {...look}
            key={item.value}
            value={item.value}
            disabled={item.disabled}
            closeOnSelect={item.closeOnSelect}
            shortcut={item.shortcut}
          >
            {item.label}
          </Item>
        );
      case 'separator':
        // biome-ignore lint/suspicious/noArrayIndexKey: separators, groups and submenus have no value; upstream keys them by place
        return Separator ? <Separator key={`separator-${index}`} /> : null;
      case 'group':
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: as above
          <Group key={`group-${index}`}>
            {item.label && <GroupLabel>{item.label}</GroupLabel>}
            {renderMenu(item.items, props)}
          </Group>
        );
      case 'checkbox': {
        const value = item.value;
        const toggle = (checked: boolean) => onCheckedChange?.(value, checked);
        return (
          <CheckboxItem
            {...look}
            key={item.value}
            value={item.value}
            disabled={item.disabled}
            checked={item.checked}
            defaultChecked={item.defaultChecked}
            closeOnSelect={item.closeOnSelect}
            onCheckedChange={toggle}
          >
            {item.label}
          </CheckboxItem>
        );
      }
      case 'radio-group': {
        const name = item.name;
        const change = (value: string) => onValueChange?.(name, value);
        return (
          <RadioGroup
            key={item.name}
            value={item.value}
            defaultValue={item.defaultValue}
            onValueChange={change}
          >
            {item.label && <GroupLabel>{item.label}</GroupLabel>}
            {item.items.map(radio => (
              <RadioItem key={radio.value} value={radio.value} disabled={radio.disabled}>
                {radio.label}
              </RadioItem>
            ))}
          </RadioGroup>
        );
      }
      case 'submenu': {
        const content = <Content>{renderMenu(item.items, props)}</Content>;
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: as above
          <Root key={`submenu-${index}`}>
            <TriggerItem {...look} disabled={item.disabled}>
              {item.label}
            </TriggerItem>
            {Positioner ? <Positioner>{content}</Positioner> : content}
          </Root>
        );
      }
      default:
        // Unreachable: `cleanMenuData` leaves out unknown kinds.
        return null;
    }
  });
}

/**
 * Renders a menu's data with its parts: items, groups, separators, checkbox items, radio groups
 * and submenus (a nested `Root` with its `TriggerItem` and `Content`). Bad entries (see
 * `menuDataProblems`) render nothing; DEV warns `WDS-B006`.
 * @experimental
 */
export function MenuItems(props: MenuItemsProps): ReactNode {
  const clean = cleanMenuData(props.items);
  useWarnProblems(props.items, clean.problems);
  return renderMenu(clean.items, props);
}
