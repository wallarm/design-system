import { InlineCodeSnippet } from '@wallarm-org/design-system/CodeSnippet';

export interface ShadowStep {
  /** The utility to write: `shadow-md`. */
  cls: string;
  /** The shadow as CSS, from the token. */
  value: string;
  /** The layer the shadow stands for. */
  layer: string;
  /** What in the system wears it. */
  use: string;
}

export interface ShadowScaleProps {
  rows: ShadowStep[];
}

/**
 * The elevation scale: every shadow on the same tile, lowest to highest, then a row a shadow
 * with the class to write (a click copies it), the layer it stands for and what wears it.
 */
export function ShadowScale({ rows }: ShadowScaleProps) {
  // The Markdown output keeps the scale as a list.
  if (import.meta.env.SSG_MD) {
    return (
      <ul>
        {rows.map(row => (
          <li key={row.cls}>
            <code>{row.cls}</code>: {row.layer}. {row.use}
          </li>
        ))}
      </ul>
    );
  }
  return (
    <div
      data-slot='shadow-scale'
      className='rp-not-doc overflow-hidden rounded-12 border border-border-primary-light'
    >
      <div aria-hidden className='doc-canvas flex flex-wrap justify-center gap-24 px-24 py-32'>
        {rows.map(row => (
          <span key={row.cls} className='flex flex-col items-center gap-12'>
            <span
              style={{ boxShadow: row.value }}
              className='h-[56px] w-[72px] rounded-8 border border-border-primary-light bg-bg-surface-2'
            />
            <span className='font-mono text-2xs text-text-secondary'>
              {row.cls.replace('shadow-', '')}
            </span>
          </span>
        ))}
      </div>
      {rows.map(row => (
        <div
          key={row.cls}
          className='flex items-center gap-12 border-t border-border-primary-light bg-bg-surface-1 px-16 py-8'
        >
          <span className='flex w-[104px] shrink-0'>
            <InlineCodeSnippet code={row.cls} size='sm' />
          </span>
          <span className='w-[200px] shrink-0 text-sm text-text-primary max-sm:w-[120px]'>
            {row.layer}
          </span>
          <span className='min-w-0 flex-1 text-sm text-text-primary'>{row.use}</span>
        </div>
      ))}
    </div>
  );
}

ShadowScale.displayName = 'ShadowScale';

// Rspress injects markdown.globalComponents as default imports.
export default ShadowScale;
