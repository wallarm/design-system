import type { FC, ReactNode } from 'react';

import { chatPermissionsContentVariants } from '../../../components/ChatPermissions/classes';
import { dropdownMenuLabelVariants } from '../../../components/DropdownMenu/classes';
import { cn } from '../../../utils/cn';
import { PopoverContent, type PopoverContentProps, PopoverTitle } from '../Popover';

export interface ChatPermissionsContentProps extends Omit<
  PopoverContentProps,
  'minWidth' | 'maxWidth'
> {
  /** Heading above the tool rows; also names the dialog. Pass `null`, `false` or `''` to hide it. */
  label?: ReactNode;
}

/** The 320px dialog; the label is a `PopoverTitle` (a `<p>`), so the kernel wires `aria-labelledby`. */
export const ChatPermissionsContent: FC<ChatPermissionsContentProps> = ({
  label = 'Always allowed in this conversation',
  className,
  children,
  ...rest
}) => {
  const hasLabel = label != null && label !== false && label !== '';

  return (
    <PopoverContent
      {...rest}
      minWidth='320px'
      maxWidth='320px'
      className={cn(chatPermissionsContentVariants(), className)}
    >
      {hasLabel && (
        <PopoverTitle asChild>
          <p className={dropdownMenuLabelVariants()}>{label}</p>
        </PopoverTitle>
      )}
      {children}
    </PopoverContent>
  );
};

ChatPermissionsContent.displayName = 'ChatPermissionsContent';
