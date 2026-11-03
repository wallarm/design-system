import { InlineCodeSnippet } from '@wallarm-org/design-system/CodeSnippet';
import { Search } from '@wallarm-org/design-system/icons/Search';

/**
 * The icon scale: the `--icon-*` tokens. The Icons page is written by hand, so the values live
 * here; a test holds them against the token metadata.
 */
export const ICON_SIZES = [
  { size: 'xs', px: 10 },
  { size: 'sm', px: 12 },
  { size: 'md', px: 16 },
  { size: 'lg', px: 20 },
  { size: 'xl', px: 24 },
  { size: '2xl', px: 32 },
] as const;

/**
 * The icon sizes side by side on the canvas, each the real icon at its real size, then a row a
 * size: what to write (a click copies it) and the size in pixels.
 */
export function IconSizes() {
  // The Markdown output keeps the sizes as a list.
  if (import.meta.env.SSG_MD) {
    return (
      <ul>
        {ICON_SIZES.map(({ size, px }) => (
          <li key={size}>
            <code>size="{size}"</code>: {px}px
          </li>
        ))}
      </ul>
    );
  }
  return (
    <div
      data-slot='icon-sizes'
      className='rp-not-doc overflow-hidden rounded-12 border border-border-primary-light'
    >
      <div
        aria-hidden
        className='doc-canvas flex min-h-[120px] items-end justify-center gap-32 p-24 text-text-primary'
      >
        {ICON_SIZES.map(({ size }) => (
          <span key={size} className='flex flex-col items-center gap-12'>
            <Search size={size} />
            <span className='font-mono text-2xs text-text-secondary'>{size}</span>
          </span>
        ))}
      </div>
      {ICON_SIZES.map(({ size, px }) => (
        <div
          key={size}
          className='flex items-center gap-12 border-t border-border-primary-light bg-bg-surface-1 px-16 py-8'
        >
          <span
            aria-hidden
            className='flex size-32 shrink-0 items-center justify-center text-text-primary'
          >
            <Search size={size} />
          </span>
          <span className='flex w-[120px] shrink-0'>
            <InlineCodeSnippet code={`size="${size}"`} size='sm' />
          </span>
          <span className='font-mono text-xs text-text-secondary'>{px}px</span>
        </div>
      ))}
    </div>
  );
}

IconSizes.displayName = 'IconSizes';

// Rspress injects markdown.globalComponents as default imports.
export default IconSizes;
