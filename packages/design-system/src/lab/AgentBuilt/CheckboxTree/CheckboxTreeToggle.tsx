import type { ComponentProps } from 'react';
import { TreeToggle, useTreeItem, useTreeState } from '@wallarm-org/behaviors/react';
import { ChevronRight } from '../../../icons';
import { cn } from '../../../recipes';
import { checkboxTreeSpacerClasses, checkboxTreeToggleClasses } from './classes';

export type CheckboxTreeToggleProps = ComponentProps<typeof TreeToggle>;

/** Opens and closes a branch; on a leaf it keeps the same space so labels line up. */
export function CheckboxTreeToggle({ className, children, ...props }: CheckboxTreeToggleProps) {
  const value = useTreeItem()?.value;
  const branch = useTreeState(
    (state, api) => value !== undefined && api.collection(state.items).isBranch(value),
  );
  if (!branch)
    return <span aria-hidden='true' className={cn(checkboxTreeSpacerClasses, className)} />;
  return (
    <TreeToggle {...props} className={cn(checkboxTreeToggleClasses, className)}>
      {children ?? <ChevronRight />}
    </TreeToggle>
  );
}

CheckboxTreeToggle.displayName = 'CheckboxTreeToggle';
