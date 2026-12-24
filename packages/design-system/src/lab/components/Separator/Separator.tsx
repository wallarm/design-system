import type { FC } from 'react';

import { separator, separatorAttrs } from '@wallarm-org/behaviors';

import type { SeparatorProps } from '../../../components/Separator';
import { separatorVariants } from '../../../components/Separator/classes';
import { cn } from '../../../utils/cn';

export type { SeparatorProps };

const { state } = separator.config;

/**
 * A 1px rule between groups of content. Role, `aria-orientation` and `data-orientation` come from
 * the behaviors `separator` primitive's root; the twin passes `decorative` explicitly, since the
 * DS default (`true`, `role="none"`) is the opposite of the primitive's. It renders its own `div`
 * with the primitive's attributes (`separatorAttrs`) rather than `SeparatorRoot`, so a consumer `data-slot`
 * (TimelineSeparator's) still lands, as in the DS.
 */
export const Separator: FC<SeparatorProps> = ({
  orientation = 'horizontal',
  decorative = true,
  spacing,
  className,
  ...props
}) => (
  <div
    {...props}
    {...separatorAttrs(state({ orientation, decorative }))}
    className={cn(separatorVariants({ orientation, spacing }), className)}
  />
);

Separator.displayName = 'Separator';
