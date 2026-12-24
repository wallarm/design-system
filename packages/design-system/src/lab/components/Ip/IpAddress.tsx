import type { FC, ReactNode } from 'react';

import { Code } from '../../../components/Code';
import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';
import {
  OverflowTooltip,
  OverflowTooltipContent,
  OverflowTooltipTrigger,
} from '../OverflowTooltip';

export interface IpAddressProps {
  children: ReactNode;
  className?: string;
}

/** The address, truncated, with the lab OverflowTooltip behind it. The DS's API and look. */
export const IpAddress: FC<IpAddressProps> = ({ className, children }) => {
  const testId = useTestId('address');

  return (
    <OverflowTooltip>
      <OverflowTooltipTrigger asChild>
        <Code
          size='m'
          data-slot='ip-address'
          data-testid={testId}
          className={cn('truncate', className)}
        >
          {children}
        </Code>
      </OverflowTooltipTrigger>
      <OverflowTooltipContent>{children}</OverflowTooltipContent>
    </OverflowTooltip>
  );
};

IpAddress.displayName = 'IpAddress';
