import type { ComponentProps } from 'react';

import { DialogClose, useTestId } from '@wallarm-org/behaviors/react';

import { X } from '../../../icons';
import { cn } from '../../../recipes';
import { closeClasses } from './classes';

export type LightboxCloseProps = ComponentProps<typeof DialogClose>;

export function LightboxClose({ className, children, ...props }: LightboxCloseProps) {
  return (
    <DialogClose
      aria-label='Close'
      data-testid={useTestId('close')}
      {...props}
      className={cn(closeClasses, className)}
    >
      {children ?? <X />}
    </DialogClose>
  );
}
LightboxClose.displayName = 'LightboxClose';
