import type { ReactNode } from 'react';

import { InlineCodeSnippet } from '@wallarm-org/design-system/CodeSnippet';
import { cn } from '@wallarm-org/design-system/utils/cn';

export interface SpacingUseRow {
  /** The distance, in pixels. */
  px: number;
  /** The component that owns it. */
  code: string;
  /** Where the distance is. */
  use: string;
}

export interface SpacingUseProps {
  /** The example above the rows. */
  demo: keyof typeof DEMOS;
  rows: SpacingUseRow[];
}

/** Space is drawn as a tint; whatever is not space is a white block on it. */
const SPACE = 'bg-bg-light-info';
const BLOCK = 'rounded-4 bg-bg-surface-1';
const MARK = 'font-mono text-2xs leading-none text-text-secondary';
const LINE = 'h-2 rounded-full bg-bg-strong-primary';
const LINE_SOFT = 'h-2 rounded-full bg-bg-primary';

/** The examples: the component's own spacing, drawn to its real pixel values. */
const DEMOS = {
  card: (
    <div
      className={cn(
        'relative flex w-[320px] flex-col gap-8 rounded-12 border border-border-info p-16',
        SPACE,
      )}
    >
      <span className={cn(MARK, 'absolute top-[3px] left-1/2 -translate-x-1/2')}>16</span>
      <div className={cn(BLOCK, 'flex h-32 items-center px-8')}>
        <span className={cn(LINE, 'w-[96px]')} />
      </div>
      <div className={cn(BLOCK, 'relative flex h-[72px] flex-col justify-center gap-8 px-8')}>
        <span className={cn(MARK, 'absolute top-[-8px] left-1/2 -translate-x-1/2 leading-[8px]')}>
          8
        </span>
        <span className={cn(LINE_SOFT, 'w-[200px]')} />
        <span className={cn(LINE_SOFT, 'w-[144px]')} />
      </div>
      <div className='relative flex items-center gap-12'>
        <div className={cn(BLOCK, 'h-32 w-[72px]')} />
        <span
          className={cn(MARK, 'absolute top-1/2 left-[72px] w-12 -translate-y-1/2 text-center')}
        >
          12
        </span>
        <div className={cn(BLOCK, 'h-32 w-[72px]')} />
      </div>
    </div>
  ),
  page: (
    <div
      className={cn(
        'relative flex w-[400px] flex-col gap-0 overflow-hidden rounded-12 border border-border-info',
        SPACE,
      )}
    >
      <span className={cn(MARK, 'absolute top-1/2 left-[6px] -translate-y-1/2')}>24</span>
      <span className={cn(MARK, 'absolute top-1/2 right-[6px] -translate-y-1/2')}>24</span>
      <div className='flex items-center gap-12 px-24 py-12'>
        <div className={cn(BLOCK, 'flex h-32 flex-1 items-center px-8')}>
          <span className={cn(LINE, 'w-[96px]')} />
        </div>
        <div className='flex gap-8'>
          <div className={cn(BLOCK, 'h-32 w-[56px]')} />
          <div className={cn(BLOCK, 'h-32 w-[56px]')} />
        </div>
      </div>
      <div className='px-24 pb-24'>
        <div className={cn(BLOCK, 'flex h-[96px] flex-col justify-center gap-8 px-8')}>
          <span className={cn(LINE_SOFT, 'w-[240px]')} />
          <span className={cn(LINE_SOFT, 'w-[176px]')} />
        </div>
      </div>
    </div>
  ),
  overlay: (
    <div
      className={cn(
        'relative flex w-[360px] flex-col overflow-hidden rounded-12 border border-border-info',
        SPACE,
      )}
    >
      <span className={cn(MARK, 'absolute top-[52px] left-[6px]')}>24</span>
      <div className='flex items-center gap-12 py-12 pr-12 pl-24'>
        <div className={cn(BLOCK, 'flex h-32 flex-1 items-center px-8')}>
          <span className={cn(LINE, 'w-[120px]')} />
        </div>
        <div className={cn(BLOCK, 'size-32')} />
      </div>
      <div className='px-24'>
        <div className={cn(BLOCK, 'flex h-[72px] flex-col justify-center gap-8 px-8')}>
          <span className={cn(LINE_SOFT, 'w-[240px]')} />
          <span className={cn(LINE_SOFT, 'w-[160px]')} />
        </div>
      </div>
      <div className='flex justify-end gap-8 px-24 py-16'>
        <div className={cn(BLOCK, 'h-32 w-[72px]')} />
        <div className={cn(BLOCK, 'h-32 w-[72px]')} />
      </div>
    </div>
  ),
} satisfies Record<string, ReactNode>;

/**
 * The spacing a component already owns: a drawing of it on the canvas with the space tinted,
 * then a row a distance: the distance as a bar, the component that owns it, where it is.
 */
export function SpacingUse({ demo, rows }: SpacingUseProps) {
  // The Markdown output keeps the distances as a list.
  if (import.meta.env.SSG_MD) {
    return (
      <ul>
        {rows.map(row => (
          <li key={row.code + row.use}>
            <code>{row.code}</code>: {row.px}px. {row.use}
          </li>
        ))}
      </ul>
    );
  }
  return (
    <div
      data-slot='spacing-use'
      className='rp-not-doc overflow-hidden rounded-12 border border-border-primary-light'
    >
      <div aria-hidden className='doc-canvas flex min-h-[240px] items-center justify-center p-24'>
        {DEMOS[demo]}
      </div>
      {rows.map(row => (
        <div
          key={row.code + row.use}
          className='flex items-center gap-12 border-t border-border-primary-light bg-bg-surface-1 px-16 py-8'
        >
          <span className='flex w-[24px] shrink-0'>
            <span
              aria-hidden
              style={{ width: row.px }}
              className='h-12 rounded-2 border border-border-info bg-bg-light-info'
            />
          </span>
          <span className='w-[40px] shrink-0 font-mono text-xs text-text-secondary'>
            {row.px}px
          </span>
          <span className='flex w-[176px] shrink-0 max-sm:w-[120px]'>
            <InlineCodeSnippet code={row.code} size='sm' className='max-w-full truncate' />
          </span>
          <span className='min-w-0 flex-1 text-sm text-text-primary'>{row.use}</span>
        </div>
      ))}
    </div>
  );
}

SpacingUse.displayName = 'SpacingUse';

// Rspress injects markdown.globalComponents as default imports.
export default SpacingUse;
