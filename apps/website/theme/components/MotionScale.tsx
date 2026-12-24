import { useState } from 'react';

import { Button } from '@wallarm-org/design-system/Button';
import { InlineCodeSnippet } from '@wallarm-org/design-system/CodeSnippet';
import { RefreshCcw } from '@wallarm-org/design-system/icons/RefreshCcw';
import { cn } from '@wallarm-org/design-system/utils/cn';

import { MOTION_DURATIONS, type MotionDuration } from './motionTokens';

/** Equal distances make the timing difference visible; replay remounts only the bars. */
export function MotionScale({ rows }: { rows: MotionDuration[] }) {
  const [replay, setReplay] = useState(0);
  if (import.meta.env.SSG_MD) return null;
  return (
    <div
      data-slot='motion-scale'
      className='rp-not-doc overflow-hidden rounded-12 border border-border-primary-light'
    >
      <div className='flex flex-wrap items-center justify-between gap-12 bg-bg-surface-1 px-16 py-12'>
        <span className='text-sm text-text-secondary'>Same distance, actual token duration</span>
        <Button variant='ghost' color='neutral' onClick={() => setReplay(value => value + 1)}>
          <RefreshCcw size='sm' />
          Replay durations
        </Button>
      </div>
      <div className='doc-canvas flex flex-col gap-12 border-t border-border-primary-light p-16'>
        {rows.map(row => (
          <div key={row.role} className='flex flex-wrap items-center gap-12'>
            <span className='flex w-192 shrink-0'>
              <InlineCodeSnippet code={MOTION_DURATIONS[row.role]} size='sm' />
            </span>
            <span className='w-48 shrink-0 font-mono text-xs text-text-secondary'>{row.value}</span>
            <span aria-hidden className='min-w-64 flex-1'>
              <span
                key={replay}
                className={cn(
                  'block h-12 origin-left scale-x-100 rounded-2 border border-border-info bg-bg-light-info transition-transform ease-out',
                  'motion-reduce:transition-opacity motion-reduce:duration-fade motion-safe:starting:scale-x-0 motion-reduce:starting:opacity-0',
                  MOTION_DURATIONS[row.role],
                )}
              />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

MotionScale.displayName = 'MotionScale';

// Rspress injects markdown.globalComponents as default imports.
export default MotionScale;
