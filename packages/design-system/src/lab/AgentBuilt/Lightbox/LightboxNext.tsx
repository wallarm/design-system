import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { ChevronRight } from '../../../icons';
import { cn } from '../../../recipes';
import { navClasses } from './classes';
import { LightboxParts } from './parts';

export type LightboxNextProps = ComponentProps<typeof LightboxParts.Next>;

export function LightboxNext({ className, children, ...props }: LightboxNextProps) {
  return (
    <LightboxParts.Next
      aria-label='Next image'
      data-testid={useTestId('next')}
      {...props}
      className={cn(navClasses, 'rtl:[&>svg]:-scale-x-100', className)}
    >
      {children ?? <ChevronRight />}
    </LightboxParts.Next>
  );
}
LightboxNext.displayName = 'LightboxNext';
