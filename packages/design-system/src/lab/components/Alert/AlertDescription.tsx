import type { FC, HTMLAttributes, ReactNode, Ref } from 'react';

import { useTestId } from '../../../utils/testId';
import {
  OverflowTooltip,
  OverflowTooltipContent,
  OverflowTooltipTrigger,
} from '../OverflowTooltip';
import { Text } from '../Text';

export interface AlertDescriptionProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  ref?: Ref<HTMLDivElement>;
  children: ReactNode;
  /** Maximum number of lines before truncation. Unset: no truncation. */
  lineClamp?: number;
}

/** components/Alert/AlertDescription on the lab OverflowTooltip: the full text shows when it is cut. */
export const AlertDescription: FC<AlertDescriptionProps> = ({
  ref,
  children,
  lineClamp,
  ...props
}) => {
  const testId = useTestId('description');

  return (
    <OverflowTooltip>
      <OverflowTooltipTrigger>
        <Text
          {...props}
          ref={ref}
          data-testid={testId}
          size='sm'
          color='secondary'
          lineClamp={lineClamp}
        >
          {children}
        </Text>
      </OverflowTooltipTrigger>
      <OverflowTooltipContent>{children}</OverflowTooltipContent>
    </OverflowTooltip>
  );
};

AlertDescription.displayName = 'AlertDescription';
