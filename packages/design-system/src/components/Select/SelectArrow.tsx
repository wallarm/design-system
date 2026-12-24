import type { FC } from 'react';

import { Select as ArkUiSelect } from '@ark-ui/react/select';

import { ChevronDown } from '../../icons';
import { cn } from '../../utils/cn';

interface SelectArrowProps {
  className?: string;
}

export const SelectArrow: FC<SelectArrowProps> = ({ className }) => (
  <ArkUiSelect.Indicator
    className={cn(
      'ml-auto icon-md transition-transform duration-fast ease-out-strong data-[state=open]:rotate-180 motion-reduce:transition-none',
      className,
    )}
    asChild
  >
    <ChevronDown />
  </ArkUiSelect.Indicator>
);
