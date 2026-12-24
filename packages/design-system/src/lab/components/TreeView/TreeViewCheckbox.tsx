import type { ComponentPropsWithRef, FC } from 'react';

import {
  TreeCheckbox as CheckboxPart,
  useTreeItem,
  useTreeState,
} from '@wallarm-org/behaviors/react';

import { Checkmark } from '../../../components/Checkmark';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { checkboxVariants } from '../Checkbox/classes';

export interface TreeViewCheckboxProps extends ComponentPropsWithRef<'div'>, TestableProps {
  asChild?: boolean;
}

/**
 * The item's check box (`role="checkbox"`, a tab stop), drawn like components/Checkbox. A click or
 * Space checks the item; Enter goes on to its row. In flat mode (`items`) it's `aria-hidden` with
 * no tab stop: Space on the row checks it, and the treeitem carries `aria-checked`.
 */
export const TreeViewCheckbox: FC<TreeViewCheckboxProps> = ({
  asChild,
  className,
  children,
  'data-testid': ownTestId,
  ...props
}) => {
  const testId = useTestId('checkbox', ownTestId);
  const item = useTreeItem();
  const value = item?.value ?? '';
  const checked = useTreeState((state, api) => api.checkedOf(state, value)) ?? false;
  const disabled = useTreeState(state => state.disabled || Boolean(item?.disabled));

  if (asChild) {
    return (
      <CheckboxPart {...props} asChild data-testid={testId} className={className}>
        {children}
      </CheckboxPart>
    );
  }
  return (
    <CheckboxPart
      {...props}
      data-testid={testId}
      className={cn(checkboxVariants({ card: false }), className)}
    >
      <div className='flex items-center justify-center self-start'>
        <Checkmark
          checkedState={checked}
          data-slot='tree-view-checkbox-indicator'
          data-disabled={disabled ? '' : undefined}
        />
      </div>
    </CheckboxPart>
  );
};

TreeViewCheckbox.displayName = 'TreeViewCheckbox';
