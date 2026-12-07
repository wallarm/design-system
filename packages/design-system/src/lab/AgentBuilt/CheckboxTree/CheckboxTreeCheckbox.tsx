import type { ComponentProps } from 'react';
import { TreeCheckbox, useTreeItem, useTreeState } from '@wallarm-org/behaviors/react';
import { Check, Minus } from '../../../icons';
import { cn } from '../../../recipes';
import { checkboxTreeCheckboxClasses } from './classes';

export type CheckboxTreeCheckboxProps = ComponentProps<typeof TreeCheckbox>;

/** The row's tri-state box: checked, unchecked, or mixed while only some of a branch is checked. */
export function CheckboxTreeCheckbox({ className, ...props }: CheckboxTreeCheckboxProps) {
  const value = useTreeItem()?.value;
  const state = useTreeState((tree, api) =>
    value === undefined ? false : api.checkedOf(tree, value),
  );
  return (
    <TreeCheckbox {...props} className={cn(checkboxTreeCheckboxClasses, className)}>
      {state === 'indeterminate' ? <Minus /> : state ? <Check /> : null}
    </TreeCheckbox>
  );
}

CheckboxTreeCheckbox.displayName = 'CheckboxTreeCheckbox';
