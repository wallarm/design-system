import { type ComponentProps, useRef } from 'react';

import { TestIdProvider, useStickToBottom } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { AttackLogContext } from './AttackLogContext';
import { rootClasses } from './classes';

export interface AttackLogProps extends ComponentProps<'div'> {
  /** The base of every part's test id. */
  'data-testid'?: string;
}

/** A log that follows its end while the reader is there (`useStickToBottom`). */
export function AttackLog({ className, ...props }: AttackLogProps) {
  const viewport = useRef<HTMLDivElement>(null);
  const { ref, state, scrollToBottom } = useStickToBottom();
  const log = { following: state.following, scrollToBottom, viewport, stickRef: ref };
  return (
    <AttackLogContext value={log}>
      <TestIdProvider value={props['data-testid']}>
        <div data-slot='attack-log' {...props} className={cn(rootClasses, className)} />
      </TestIdProvider>
    </AttackLogContext>
  );
}
