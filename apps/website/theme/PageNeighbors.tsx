import { withBase } from '@rspress/core/runtime';
import { Link, usePrevNextPage } from '@rspress/core/theme-original';
import { ArrowLeft } from '@wallarm-org/design-system/icons/ArrowLeft';
import { ArrowRight } from '@wallarm-org/design-system/icons/ArrowRight';
import { cn } from '@wallarm-org/design-system/utils/cn';

/**
 * One neighbor: the same card as on an overview page, a hairline and smooth corners, with a small
 * mono label over the page's name. Hover darkens the hairline and moves the arrow (the same one as on the landing page) a step
 * the way the link leads; no fill, no color.
 */
const CARD = cn(
  'group/near flex min-w-0 flex-col gap-4 landing-round border border-border-primary-light bg-bg-surface-1 px-16 py-12 no-underline transition-colors',
  'hover:border-border-primary',
  'outline-none focus-visible:border-border-strong-primary focus-visible:ring-3 focus-visible:ring-focus-primary',
);
const LABEL = 'font-mono text-xs text-text-secondary';
const NAME =
  'flex min-w-0 items-center gap-8 font-sans-display text-base font-medium text-text-primary';
const ARROW =
  'shrink-0 text-text-secondary transition-[transform,color] duration-200 group-hover/near:text-text-primary motion-reduce:transition-none';

/**
 * The foot of a page: where to go before and after it, in sidebar order. Replaces the stock
 * Rspress footer (its "Edit this page" and "Last updated" are not shown on this site).
 */
export function DocFooter() {
  const { prevPage, nextPage } = usePrevNextPage();
  const prev = prevPage && 'link' in prevPage && prevPage.link ? prevPage : null;
  const next = nextPage && 'link' in nextPage && nextPage.link ? nextPage : null;
  if (!prev && !next) return null;

  return (
    <nav
      aria-label='Pages'
      className='rp-not-doc mt-64 grid grid-cols-2 gap-16 max-sm:grid-cols-1'
      data-slot='page-neighbors'
    >
      {prev ? (
        <Link href={withBase(prev.link ?? '')} className={CARD}>
          <span className={LABEL}>previous</span>
          <span className={NAME}>
            <ArrowLeft size='md' className={cn(ARROW, 'group-hover/near:-translate-x-2')} />
            <span className='truncate'>{prev.text}</span>
          </span>
        </Link>
      ) : (
        <span className='max-sm:hidden' />
      )}
      {next && (
        <Link href={withBase(next.link ?? '')} className={cn(CARD, 'items-end text-right')}>
          <span className={LABEL}>next</span>
          <span className={NAME}>
            <span className='truncate'>{next.text}</span>
            <ArrowRight size='md' className={cn(ARROW, 'group-hover/near:translate-x-2')} />
          </span>
        </Link>
      )}
    </nav>
  );
}

DocFooter.displayName = 'DocFooter';
