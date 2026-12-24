import type { FC, HTMLAttributes, Ref } from 'react';

import { MenuSeparator } from '@wallarm-org/behaviors/react';

import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';

export type DropdownMenuSeparatorProps = HTMLAttributes<HTMLHRElement> & {
  ref?: Ref<HTMLHRElement>;
};

/** An `<hr role="separator">` between groups of items, as Ark's. */
export const DropdownMenuSeparator: FC<DropdownMenuSeparatorProps> = ({ className, ...props }) => {
  const testId = useTestId('separator');

  return (
    <MenuSeparator asChild>
      <hr
        data-testid={testId}
        className={cn('mx-8 my-4 h-px border-none bg-border-primary', className)}
        {...props}
      />
    </MenuSeparator>
  );
};

DropdownMenuSeparator.displayName = 'DropdownMenuSeparator';
