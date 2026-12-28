import type { FC, Ref } from 'react';

import { Button, type ButtonProps } from '../../../components/Button';
import { Ellipsis } from '../../../icons';
import { useTestId } from '../../../utils/testId';

export type SegmentedTabsTriggerButtonProps = Omit<
  ButtonProps<'span'>,
  'children' | 'variant' | 'color' | 'size' | 'tabIndex' | 'as'
> & { ref?: Ref<HTMLElement> };

/** The hover "⋯" inside a trigger, usually a DropdownMenu trigger; out of the Tab order. */
export const SegmentedTabsTriggerButton: FC<SegmentedTabsTriggerButtonProps> = ({
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('trigger-button', testIdProp);

  return (
    <Button
      {...props}
      data-testid={testId}
      as='span'
      variant='ghost'
      color='neutral'
      size='small'
      data-slot='segmented-tabs-trigger-button'
      tabIndex={-1}
    >
      <Ellipsis />
    </Button>
  );
};

SegmentedTabsTriggerButton.displayName = 'SegmentedTabsTriggerButton';
