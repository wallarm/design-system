import {
  type ButtonHTMLAttributes,
  Children,
  type FC,
  isValidElement,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from 'react';
import type { TestableProps } from '../../../utils/testId';
import type { SelectDataItem } from '../Select/collection';
import { SelectFilterButton } from '../Select/SelectFilterButton';
import { SelectFilterClear } from '../Select/SelectFilterClear';
import { useFilterCascadeContext } from './FilterCascadeContext';
import type { CascadeItem } from './lib';

export { OPEN_LOOK } from '../Select/SelectFilterButton';

export interface FilterCascadeClearProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    TestableProps {
  ref?: Ref<HTMLButtonElement>;
}

/**
 * The ✕ that clears the path. `FilterCascadeTrigger` renders one on its own; pass a
 * `FilterCascadeClear` as the trigger's child to replace it (for example to add attributes).
 * Renders only while a path is picked, and hands focus back to the trigger before it disappears.
 * The Select's `SelectFilterClear` under DS's `data-slot`; the click stops here, as in DS.
 */
export const FilterCascadeClear: FC<FilterCascadeClearProps> = ({ onClick, ...props }) => {
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (!event.defaultPrevented) event.stopPropagation();
  };
  return <SelectFilterClear {...props} data-slot='filter-cascade-clear' onClick={handleClick} />;
};

FilterCascadeClear.displayName = 'FilterCascadeClear';

export interface FilterCascadeTriggerProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'>,
    TestableProps {
  ref?: Ref<HTMLButtonElement>;
  /** Only a `<FilterCascadeClear />`, to replace the default ✕ (for example to add attributes). */
  children?: ReactNode;
}

/**
 * The 36px pill, dashed while unset, solid once a path is picked: the Select's
 * `SelectFilterButton` in path mode, under DS's `data-slot`. It reads «Name» and then
 * «Name · ● a › ● b» (the icons from `accessors.getIcon`); only the earlier segments truncate, the
 * last one stays whole, and a tooltip carries the whole path. The ✕ clears the path; so do
 * Backspace and Delete on the focused trigger.
 */
export const FilterCascadeTrigger: FC<FilterCascadeTriggerProps> = ({ children, ...props }) => {
  const { accessors, label } = useFilterCascadeContext();
  const customClear = Children.toArray(children).find(
    child => isValidElement(child) && child.type === FilterCascadeClear,
  );
  const renderIcon = (item: SelectDataItem) => {
    const { data } = item as CascadeItem;
    return data === undefined ? null : accessors.getIcon?.(data);
  };
  return (
    <SelectFilterButton
      {...props}
      label={label}
      renderIcon={renderIcon}
      data-slot='filter-cascade-control'
    >
      {customClear ?? <FilterCascadeClear />}
    </SelectFilterButton>
  );
};

FilterCascadeTrigger.displayName = 'FilterCascadeTrigger';
