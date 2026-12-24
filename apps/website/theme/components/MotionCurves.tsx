import { InlineCodeSnippet } from '@wallarm-org/design-system/CodeSnippet';

import type { MotionCurve } from './motionTokens';

/** Static plots stay readable with reduced motion; geometry comes from the theme tokens. */
export function MotionCurves({ rows }: { rows: MotionCurve[] }) {
  if (import.meta.env.SSG_MD) return null;
  return (
    <div data-slot='motion-curves' className='rp-not-doc grid grid-cols-1 gap-16 sm:grid-cols-2'>
      {rows.map(row => (
        <div
          key={row.name}
          className='overflow-hidden rounded-12 border border-border-primary-light'
        >
          <div className='doc-canvas flex items-center justify-center p-24'>
            <svg
              viewBox='0 0 120 120'
              role='img'
              aria-label={`${row.name}: progress over time`}
              className='size-144'
            >
              <path d='M10 10 V110 H110' fill='none' className='stroke-border-primary' />
              <path
                d='M10 110 L110 10'
                fill='none'
                strokeDasharray='4 4'
                className='stroke-border-primary'
              />
              <path d={row.path} fill='none' strokeWidth='2' className='stroke-text-primary' />
            </svg>
          </div>
          <div className='flex flex-col items-start gap-8 border-t border-border-primary-light bg-bg-surface-1 p-16'>
            <InlineCodeSnippet code={row.name} size='sm' />
            <span className='font-mono text-xs text-text-secondary'>{row.value}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

MotionCurves.displayName = 'MotionCurves';

// Rspress injects markdown.globalComponents as default imports.
export default MotionCurves;
