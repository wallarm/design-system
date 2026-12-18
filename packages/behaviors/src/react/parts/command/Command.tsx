import { createContext, type ReactElement, useContext, useId } from 'react';
import {
  type CommandApi,
  type CommandOptions,
  type CommandState,
  command,
} from '../../../primitives/command/commandPrimitive';
import { createParts, type PartSpec, type Parts, type PartsRoot } from '../../createParts';

type CommandSlots = (typeof command)['config']['slots'];

/**
 * Each part's element; a `{ as, slot }` keeps a styled component's own `data-slot`.
 * @experimental
 */
export type CommandElements = { [K in keyof CommandSlots]: PartSpec };

/** @experimental */
export type CommandParts<E extends CommandElements> = Parts<CommandOptions, E, CommandSlots> &
  PartsRoot<CommandState, CommandApi>;

type Inner = (props: Record<string, unknown>) => ReactElement;

/**
 * Command parts on the kernel `command` primitive. An `Item` or `Group` without a `value` gets a
 * key of its own (`useId`), so attributes that name it render in its first pass.
 * @stable
 */
/*! @__NO_SIDE_EFFECTS__ */ export function createCommandParts<E extends CommandElements>(
  elements: E,
): CommandParts<E> {
  const parts = createParts(command, elements);
  const GroupKey = createContext<string | undefined>(undefined);
  const ItemPart = parts.Item as unknown as Inner;
  const GroupPart = parts.Group as unknown as Inner;
  const GroupLabelPart = parts.GroupLabel as unknown as Inner;
  function Item(props: Record<string, unknown> & { value?: string }) {
    const own = useId();
    return <ItemPart {...props} value={props.value ?? own} />;
  }
  Item.displayName = parts.Item.displayName;
  function Group(props: Record<string, unknown> & { value?: string }) {
    const own = useId();
    const key = props.value ?? own;
    return (
      <GroupKey value={key}>
        <GroupPart {...props} value={key} />
      </GroupKey>
    );
  }
  Group.displayName = parts.Group.displayName;
  function GroupLabel(props: Record<string, unknown> & { value?: string }) {
    const key = useContext(GroupKey);
    return <GroupLabelPart {...props} value={props.value ?? key} />;
  }
  GroupLabel.displayName = parts.GroupLabel.displayName;
  return Object.assign({}, parts, { Item, Group, GroupLabel }) as unknown as CommandParts<E>;
}

const parts = createCommandParts({
  root: 'div',
  input: 'input',
  list: 'div',
  item: 'div',
  group: 'div',
  'group-label': 'div',
  empty: 'div',
  status: 'div',
});

/**
 * Unstyled Command parts on the behaviors kernel; published from `./react` as `Command<Part>`.
 * @stable
 */
export const { Root, Input, List, Item, Group, GroupLabel, Empty, Status } = parts;
/**
 * `select(state, api)` of the enclosing Command Root (e.g. its `query`).
 * @experimental
 */
export const useCommandState = parts.useRoot;
