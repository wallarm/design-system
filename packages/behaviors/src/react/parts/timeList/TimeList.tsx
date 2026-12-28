import { type ComponentProps, Fragment, type ReactNode } from 'react';

import { type TimeListOption, timeList } from '../../../primitives/timeList/timeListPrimitive';
import { createParts } from '../../createParts';

const parts = createParts(timeList, {
  root: null,
  control: 'div',
  list: 'div',
  option: 'div',
});
const ListPart = parts.List;

/**
 * Unstyled TimeList parts on the behaviors kernel; published from `./react` as `TimeListRoot` (no
 * element: the options), `TimeListControl` (around the input's segments and the list: focus
 * opens it, its keys drive it) and `TimeListOption` (one time, by `value`). Spread
 * `api.anchorAttrs(state)` on the focused segment.
 * @experimental
 */
export const { Root, Control, Option } = parts;

/**
 * `select(state, api)` of the enclosing TimeList Root, like `api.options(state)` to render the
 * options or `api.anchorAttrs(state)` for the focused segment.
 * @experimental
 */
export const useTimeListState = parts.useRoot;

/** @experimental */
export type ListProps = Omit<ComponentProps<typeof ListPart>, 'children'> & {
  /**
   * A function of each option (`value`, `label`, `selected`) that renders its `TimeListOption`,
   * or content of your own. With none, a bare `TimeListOption` with its label each.
   */
  children?: ReactNode | ((option: TimeListOption) => ReactNode);
};

/**
 * The `listbox`, published as `TimeListList`. It renders its children once per option of the
 * enclosing Root, in order, when they are a function.
 * @experimental
 */
export function List({ children, ...props }: ListProps) {
  const options = useTimeListState((state, api) => api.options(state));
  const renderOption = (option: TimeListOption) => (
    <Fragment key={option.value}>
      {typeof children === 'function' ? (
        children(option)
      ) : (
        <parts.Option value={option.value}>{option.label}</parts.Option>
      )}
    </Fragment>
  );
  return (
    <ListPart {...props}>
      {children === undefined || typeof children === 'function'
        ? options?.map(renderOption)
        : children}
    </ListPart>
  );
}
List.displayName = 'TimeListList';
