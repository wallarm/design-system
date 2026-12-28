import type { FC, HTMLAttributes, ReactNode, Ref } from 'react';

import { useTestId } from '../../../utils/testId';
import {
  OverflowTooltip,
  OverflowTooltipContent,
  OverflowTooltipTrigger,
} from '../OverflowTooltip';
import { Text } from '../Text';

export interface AlertTitleProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  ref?: Ref<HTMLDivElement>;
  children: ReactNode;
  /** Maximum number of lines before truncation. Unset: no truncation. */
  lineClamp?: number;
}

/** components/Alert/AlertTitle on the lab OverflowTooltip: the full title shows when it is cut. */
export const AlertTitle: FC<AlertTitleProps> = ({ ref, children, lineClamp, ...props }) => {
  const testId = useTestId('title');

  return (
    <OverflowTooltip>
      <OverflowTooltipTrigger>
        <Text
          {...props}
          ref={ref}
          data-testid={testId}
          size='sm'
          weight='medium'
          color='primary'
          lineClamp={lineClamp}
        >
          {children}
        </Text>
      </OverflowTooltipTrigger>
      <OverflowTooltipContent>{children}</OverflowTooltipContent>
    </OverflowTooltip>
  );
};

AlertTitle.displayName = 'AlertTitle';
