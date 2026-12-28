import type { FC, HTMLAttributes, Ref } from 'react';

import { useDateFormat } from '../../../components/DateFormatProvider/useDateFormat';
// The DS file: an `li` and its unread context, no Ark.
import { useNotificationCenterItemUnread } from '../../../components/NotificationCenter/NotificationCenterItem';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { formatAbsoluteTime, formatCompactRelativeTime, toInstant } from '../../lib/formatDateTime';
import { usePresence } from '../../lib/presence';
import { Indicator } from '../Indicator';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';

export interface NotificationCenterItemTimeProps
  extends Omit<HTMLAttributes<HTMLTimeElement>, 'children'>, TestableProps {
  ref?: Ref<HTMLTimeElement>;
  /** ISO string, Date or Unix timestamp (ms). A date-only `YYYY-MM-DD` is local midnight. */
  value: string | Date | number;
}

/**
 * Compact age ("3m", "2h") with the unread dot; the exact time is in a tooltip. On the lab Tooltip
 * and the lab formatter (no date-fns): a date-only string reads as local midnight (OB-D4 fix, as
 * the lab FormatDateTime).
 */
export const NotificationCenterItemTime: FC<NotificationCenterItemTimeProps> = ({
  ref,
  value,
  className,
  'data-testid': testIdProp,
  ...props
}) => {
  const unread = useNotificationCenterItemUnread();
  const dot = usePresence(unread);
  const attachDot = (el: HTMLSpanElement | null) => dot.attach(el);
  const dateFormat = useDateFormat();
  const testId = useTestId('time', testIdProp);
  const date = toInstant(value);
  const valid = !Number.isNaN(date.getTime());

  return (
    <Tooltip disabled={!valid} data-testid={testId}>
      <TooltipTrigger asChild data-testid={testId}>
        <time
          {...props}
          ref={ref}
          dateTime={valid ? date.toISOString() : undefined}
          data-slot='notification-center-item-time'
          className={cn(
            'relative z-1 flex items-center gap-4 font-sans-display text-xs whitespace-nowrap text-text-secondary',
            className,
          )}
        >
          {dot.mounted && (
            <Indicator
              ref={attachDot}
              data-state={dot.state}
              aria-hidden
              size='sm'
              color='info'
              className='motion-popup ease-out [--ds-motion-enter:var(--transition-duration-fade)] [--ds-motion-exit:var(--transition-duration-fade-exit)] [--ds-motion-scale:1]'
            />
          )}
          {formatCompactRelativeTime(date, undefined, dateFormat)}
        </time>
      </TooltipTrigger>
      <TooltipContent>{valid && formatAbsoluteTime(date, dateFormat)}</TooltipContent>
    </Tooltip>
  );
};

NotificationCenterItemTime.displayName = 'NotificationCenterItemTime';
