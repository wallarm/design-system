import type { FC } from 'react';

import { filterDropdownLabelVariants } from '../../../components/FilterDropdown/classes';
import { cn } from '../../../utils/cn';
import { TestIdProvider } from '../../../utils/testId';
import {
  OverflowTooltip,
  OverflowTooltipContent,
  OverflowTooltipTrigger,
} from '../OverflowTooltip';

export interface SelectFilterTextProps {
  text: string;
  emphasis: 'name' | 'value';
  className?: string;
}

/** @internal One line of the filter pill that ellipsises and shows the full text on hover; out of
 * the test-id cascade (DS FilterDropdown's). */
export const SelectFilterText: FC<SelectFilterTextProps> = ({ text, emphasis, className }) => (
  <TestIdProvider value={undefined}>
    <OverflowTooltip>
      <OverflowTooltipTrigger>
        <span className={cn(filterDropdownLabelVariants({ emphasis }), className)}>{text}</span>
      </OverflowTooltipTrigger>
      <OverflowTooltipContent>{text}</OverflowTooltipContent>
    </OverflowTooltip>
  </TestIdProvider>
);

SelectFilterText.displayName = 'SelectFilterText';
