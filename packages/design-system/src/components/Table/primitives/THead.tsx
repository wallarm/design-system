import type { ComponentPropsWithRef, FC } from 'react';

import { cn } from '../../../utils/cn';

export const THead: FC<ComponentPropsWithRef<'thead'>> = ({ ref, className, ...props }) => (
  // oxlint-disable-next-line jsx-a11y/no-redundant-roles -- Explicit: window mode lays the table out as two role='presentation' tables, which would strip the implied role.
  <thead ref={ref} role='rowgroup' className={cn(className)} {...props} />
);
THead.displayName = 'THead';
