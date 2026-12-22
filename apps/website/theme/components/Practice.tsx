import type { ReactNode } from 'react';

import { Badge } from '@wallarm-org/design-system/Badge';

export interface PracticeProps {
  kind: 'do' | 'dont';
  /** The practice, as written in the guide. */
  children: ReactNode;
}

/**
 * One row of a component page's Best practices: a Do or Don't badge and the practice beside it.
 * The rows stack inside `.practices`, which draws the frame and the lines between them.
 */
export function Practice({ kind, children }: PracticeProps) {
  const label = kind === 'do' ? 'do' : "don't";
  if (import.meta.env.SSG_MD) {
    return (
      <>
        <p>{kind === 'do' ? 'Do' : "Don't"}:</p>
        {children}
      </>
    );
  }
  return (
    <div data-slot='practice' className='flex items-start gap-16 px-16 py-12'>
      <div className='rp-not-doc flex h-24 w-56 shrink-0 items-center'>
        <Badge
          color={kind === 'do' ? 'green' : 'red'}
          type='secondary'
          textVariant='code'
          size='medium'
        >
          {label}
        </Badge>
      </div>
      <div className='min-w-0 flex-1'>{children}</div>
    </div>
  );
}

Practice.displayName = 'Practice';

// Rspress injects markdown.globalComponents as default imports.
export default Practice;
