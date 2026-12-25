import type { LiHTMLAttributes, Ref } from 'react';

import { cva } from 'class-variance-authority';

import { cn } from '../../utils/cn';
import { type TestableProps, useTestId } from '../../utils/testId';

const itemVariants = cva('shrink-0');
export interface MarqueeItemProps extends LiHTMLAttributes<HTMLLIElement>, TestableProps {
  ref?: Ref<HTMLLIElement>;
}
export const MarqueeItem = ({
  className,
  'data-testid': testIdProp,
  ...props
}: MarqueeItemProps) => (
  <li
    {...props}
    data-slot='marquee-item'
    data-testid={useTestId('item', testIdProp)}
    className={cn(itemVariants(), className)}
  />
);
MarqueeItem.displayName = 'MarqueeItem';
