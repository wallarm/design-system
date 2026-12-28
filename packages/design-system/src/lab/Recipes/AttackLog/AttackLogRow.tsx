import { type ComponentProps, use } from 'react';

import { TestIdProvider, useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { AttackLogRowContext } from './AttackLogContext';
import { rowClasses } from './classes';

export interface AttackLogRowProps extends ComponentProps<'div'> {
  /** The event's key: keys its test id, the base of the parts inside. */
  value: number | string;
  'data-testid'?: string;
}

/** One event, placed where `AttackLogViewport` puts the row it renders. */
export function AttackLogRow({ value, className, style, ...props }: AttackLogRowProps) {
  const row = use(AttackLogRowContext);
  if (!row) throw new Error('<AttackLogRow> must be rendered by <AttackLogViewport>.');
  const testId = useTestId(`row-${value}`, props['data-testid']);
  return (
    <TestIdProvider value={testId}>
      <div
        role='listitem'
        aria-setsize={row.count}
        aria-posinset={row.index + 1}
        data-slot='attack-log-row'
        data-testid={testId}
        {...props}
        className={cn(rowClasses, className)}
        style={{ top: row.start, ...style }}
      />
    </TestIdProvider>
  );
}
