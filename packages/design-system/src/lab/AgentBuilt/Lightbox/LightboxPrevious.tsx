import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { ChevronLeft } from '../../../icons';
import { cn } from '../../../recipes';
import { navClasses } from './classes';
import { LightboxParts } from './parts';

export type LightboxPreviousProps = ComponentProps<typeof LightboxParts.Previous>;

export function LightboxPrevious({ className, children, ...props }: LightboxPreviousProps) {
  return (
    <LightboxParts.Previous
      aria-label='Previous image'
      data-testid={useTestId('previous')}
      {...props}
      className={cn(navClasses, 'rtl:[&>svg]:-scale-x-100', className)}
    >
      {children ?? <ChevronLeft />}
    </LightboxParts.Previous>
  );
}
LightboxPrevious.displayName = 'LightboxPrevious';
