import type { FC, HTMLAttributes, Ref } from 'react';

import { useDateFormat } from '../../../components/DateFormatProvider/useDateFormat';
import { Text } from '../../../components/Text';
import { cn } from '../../../utils/cn';
import type { TestableProps } from '../../../utils/testId';
import {
  formatAbsoluteDate,
  formatAbsoluteTime,
  formatRelativeTime,
  formatTimeOnly,
  toInstant,
} from '../../lib/formatDateTime';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';

type FormatDateTimeFormat = 'relative' | 'date' | 'datetime';

type FormatDateTimeLayout = 'stacked' | 'inline';

interface FormatDateTimeBaseProps {
  /** ISO string, Date object, or Unix timestamp (ms) */
  value: string | Date | number | null | undefined;
  /** Display format. Default: 'relative' */
  format?: FormatDateTimeFormat;
  /**
   * Datetime layout. `stacked` puts date over time; `inline` puts them on one
   * line. Only affects `format='datetime'`. Default: 'stacked'
   */
  layout?: FormatDateTimeLayout;
  /** Show seconds in the relative-format tooltip. Default: true */
  showSeconds?: boolean;
  ref?: Ref<HTMLTimeElement>;
}

type FormatDateTimeNativeProps = Omit<HTMLAttributes<HTMLTimeElement>, 'className'>;

export type FormatDateTimeProps = FormatDateTimeNativeProps &
  FormatDateTimeBaseProps &
  TestableProps;

/**
 * DS `FormatDateTime` on the lab Tooltip and the date-fns-free lab formatter (R176): same props,
 * DOM and text. A date-only `YYYY-MM-DD` reads as local midnight (OB-D4 fix, `toInstant`).
 */
export const FormatDateTime: FC<FormatDateTimeProps> = ({
  value,
  format = 'relative',
  layout = 'stacked',
  showSeconds = true,
  ref,
  ...props
}) => {
  const dateFormat = useDateFormat();

  // Null / undefined → em dash with "No data"; invalid → em dash alone (OB-D8, copied).
  if (value == null) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <time className='tabular-nums' ref={ref} data-slot='format-date-time' {...props}>
            <Text size='sm' color='secondary'>
              —
            </Text>
          </time>
        </TooltipTrigger>
        <TooltipContent>No data</TooltipContent>
      </Tooltip>
    );
  }

  const date = toInstant(value);

  if (Number.isNaN(date.getTime())) {
    return (
      <time className='tabular-nums' ref={ref} data-slot='format-date-time' {...props}>
        <Text size='sm' color='secondary'>
          —
        </Text>
      </time>
    );
  }

  const isoString = date.toISOString();
  const tooltipText = formatAbsoluteTime(date, { showSeconds, ...dateFormat });

  // Relative: "3 hours ago" with dashed underline
  if (format === 'relative') {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <time
            className='tabular-nums'
            ref={ref}
            dateTime={isoString}
            data-slot='format-date-time'
            {...props}
          >
            <Text size='sm'>
              <span
                className={cn(
                  'border-b-1 border-dashed border-border-strong-primary whitespace-nowrap',
                )}
              >
                {formatRelativeTime(date, undefined, dateFormat)}
              </span>
            </Text>
          </time>
        </TooltipTrigger>
        <TooltipContent>{tooltipText}</TooltipContent>
      </Tooltip>
    );
  }

  // Datetime: date + time, stacked (two lines) or inline (one line). No tooltip.
  if (format === 'datetime') {
    return (
      <time
        ref={ref}
        dateTime={isoString}
        className={cn(
          'inline-flex whitespace-nowrap tabular-nums',
          layout === 'inline' ? 'items-baseline gap-4' : 'flex-col',
        )}
        data-slot='format-date-time'
        {...props}
      >
        <Text size='sm'>{formatAbsoluteDate(date, undefined, dateFormat)}</Text>
        <Text size='sm' color='secondary'>
          {formatTimeOnly(date, dateFormat)}
        </Text>
      </time>
    );
  }

  // Date: absolute date. No tooltip.
  return (
    <time
      ref={ref}
      dateTime={isoString}
      className='inline-flex flex-col whitespace-nowrap tabular-nums'
      data-slot='format-date-time'
      {...props}
    >
      <Text size='sm'>{formatAbsoluteDate(date, undefined, dateFormat)}</Text>
    </time>
  );
};

FormatDateTime.displayName = 'FormatDateTime';
