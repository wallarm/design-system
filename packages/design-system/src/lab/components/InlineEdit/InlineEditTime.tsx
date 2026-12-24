import type { FC } from 'react';

import { useTestId } from '../../../utils/testId';
import { TimeInput, type TimeInputProps } from '../TimeInput';
import { useInlineEdit, useInlineEditSubmitMode } from './InlineEditContext';

export type InlineEditTimeProps = Omit<TimeInputProps, 'value' | 'onValueChange'>;

/**
 * Commits on blur: a time has no "selection complete" event. The time list is inline (not
 * portaled) and keeps focus on the segment, so focus never leaves the control while picking.
 * The draft is an ISO time (`'HH:mm'`) or `null`, the lab TimeInput's own value.
 */
export const InlineEditTime: FC<InlineEditTimeProps> = ({
  'data-testid': testIdProp,
  granularity = 'minute',
  showTimeDropdown = true,
  showIcon = false,
  size = 'inline-edit',
  ...props
}) => {
  const testId = useTestId('input', testIdProp);
  const { value, setValue } = useInlineEdit();
  useInlineEditSubmitMode('blur');
  const handleValueChange = (next: string | null) => setValue(next);

  return (
    <TimeInput
      {...props}
      data-testid={testId}
      granularity={granularity}
      showTimeDropdown={showTimeDropdown}
      showIcon={showIcon}
      size={size}
      value={typeof value === 'string' ? value : null}
      onValueChange={handleValueChange}
    />
  );
};

InlineEditTime.displayName = 'InlineEditTime';
