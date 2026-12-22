import { Button } from '@wallarm-org/design-system/Button';
import { InlineCodeSnippet } from '@wallarm-org/design-system/CodeSnippet';
import { cn } from '@wallarm-org/design-system/utils/cn';

/** The ring classes, spelled out so Tailwind sees them. */
const RING = {
  primary: 'ring-focus-primary',
  brand: 'ring-focus-brand',
  destructive: 'ring-focus-destructive',
  'destructive-hover': 'ring-focus-destructive-hover',
};

export interface FocusRing {
  /** The suffix of the token: `primary`, `brand`. */
  token: keyof typeof RING;
  /** The color the ring is mixed from: `slate-400 at 30%`. */
  value: string;
  /** Which controls take it. */
  use: string;
}

export interface FocusRingsProps {
  rows: FocusRing[];
}

/** A control as it looks with keyboard focus: the ring is drawn on a wrapper of the same radius. */
const focused = (ring: keyof typeof RING) => cn('inline-flex rounded-8 ring-3', RING[ring]);

/**
 * The focus ring on real controls, one per ring color, then a row a color: the ring itself, the
 * class to write (a click copies it), what it is mixed from and which controls take it.
 */
export function FocusRings({ rows }: FocusRingsProps) {
  // The Markdown output keeps the rings as a list.
  if (import.meta.env.SSG_MD) {
    return (
      <ul>
        {rows.map(row => (
          <li key={row.token}>
            <code>{RING[row.token]}</code>: {row.value}. {row.use}
          </li>
        ))}
      </ul>
    );
  }
  return (
    <div
      data-slot='focus-rings'
      className='rp-not-doc overflow-hidden rounded-12 border border-border-primary-light'
    >
      <div
        aria-hidden
        inert
        className='doc-canvas flex min-h-[160px] flex-wrap items-center justify-center gap-24 p-24'
      >
        <span className={focused('primary')}>
          <Button variant='outline' color='neutral'>
            Cancel
          </Button>
        </span>
        <span className={focused('brand')}>
          <Button variant='primary' color='brand'>
            Save rule
          </Button>
        </span>
        <span className={focused('destructive')}>
          <Button variant='primary' color='destructive'>
            Delete
          </Button>
        </span>
        <span
          className={cn(
            focused('primary'),
            'h-32 w-[160px] items-center border border-border-strong-primary bg-bg-surface-1 px-12 text-sm text-text-primary',
          )}
        >
          api.example.com
        </span>
      </div>
      {rows.map(row => (
        <div
          key={row.token}
          className='flex items-center gap-12 border-t border-border-primary-light bg-bg-surface-1 px-16 py-8'
        >
          <span aria-hidden className='flex size-20 shrink-0 items-center justify-center'>
            <span
              className={cn(
                'size-10 rounded-2 border border-border-primary bg-bg-surface-1 ring-3',
                RING[row.token],
              )}
            />
          </span>
          <span className='flex w-[216px] shrink-0 max-sm:w-[144px]'>
            <InlineCodeSnippet code={RING[row.token]} size='sm' className='max-w-full truncate' />
          </span>
          <span className='w-[152px] shrink-0 font-mono text-xs whitespace-nowrap text-text-secondary max-sm:hidden'>
            {row.value}
          </span>
          <span className='min-w-0 flex-1 text-sm text-text-primary'>{row.use}</span>
        </div>
      ))}
    </div>
  );
}

FocusRings.displayName = 'FocusRings';

// Rspress injects markdown.globalComponents as default imports.
export default FocusRings;
