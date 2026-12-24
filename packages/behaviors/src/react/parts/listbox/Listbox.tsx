import { type ComponentProps, createContext, useContext, useId } from 'react';

import { listbox } from '../../../primitives/listbox/listboxPrimitive';
import { createParts } from '../../createParts';

const parts = createParts(listbox, {
  root: 'div',
  item: 'div',
  'item-text': 'span',
  'item-description': 'span',
  'item-indicator': 'div',
  group: 'div',
  'group-label': 'div',
});
const GroupPart = parts.Group;
const GroupLabelPart = parts.GroupLabel;

// The enclosing Group's key, which its GroupLabel's id is built from.
const GroupKey = createContext<string | undefined>(undefined);

/**
 * Unstyled Listbox parts on the behaviors kernel; published from `./react` as `Listbox<Part>`.
 * @stable
 */
export const { Root, Item, ItemText, ItemDescription, ItemIndicator } = parts;

/**
 * A `role="group"` of options, labelled by its GroupLabel. Its key is `value`, else an id of its own.
 * @stable
 */
export function Group(props: ComponentProps<typeof GroupPart>) {
  const own = useId();
  const key = props.value ?? own;
  return (
    <GroupKey value={key}>
      <GroupPart {...props} value={key} />
    </GroupKey>
  );
}
Group.displayName = 'ListboxGroup';

/**
 * The name of the enclosing Group.
 * @stable
 */
export function GroupLabel(props: ComponentProps<typeof GroupLabelPart>) {
  const key = useContext(GroupKey);
  return <GroupLabelPart {...props} value={props.value ?? key} />;
}
GroupLabel.displayName = 'ListboxGroupLabel';

/**
 * `select(state, api)` of the enclosing Listbox Root (e.g. its `value`, for a selected look).
 * @stable
 */
export const useListboxState = parts.useRoot;
