import { InlineCodeSnippet } from '@wallarm-org/design-system/CodeSnippet';

export interface RadiusStep {
  /** The utility to write: `rounded-8`. */
  cls: string;
  /** The radius as CSS: `8px`, `9999px`. */
  value: string;
  /** What in the system has this corner. */
  use: string;
}

export interface RadiusScaleProps {
  rows: RadiusStep[];
}

const label = (value: string): string => (Number.parseInt(value, 10) > 999 ? 'full' : value);

/**
 * The radius scale: every step as a tile on the canvas, then a row a step with its corner, the
 * class to write (a click copies it), the value and what in the system wears it.
 */
export function RadiusScale({ rows }: RadiusScaleProps) {
  // The Markdown output keeps the scale as a list.
  if (import.meta.env.SSG_MD) {
    return (
      <ul>
        {rows.map(row => (
          <li key={row.cls}>
            <code>{row.cls}</code>: {label(row.value)}. {row.use}
          </li>
        ))}
      </ul>
    );
  }
  return (
    <div
      data-slot='radius-scale'
      className='rp-not-doc overflow-hidden rounded-12 border border-border-primary-light'
    >
      <div aria-hidden className='doc-canvas flex justify-center p-24'>
        {/* Six a row, so eleven steps break into two even rows. */}
        <div className='flex max-w-[416px] flex-wrap justify-center gap-16'>
          {rows.map(row => (
            <span key={row.cls} className='flex flex-col items-center gap-8'>
              <span
                style={{ borderRadius: row.value }}
                className='size-[56px] border border-border-strong-primary bg-bg-surface-1'
              />
              <span className='font-mono text-2xs text-text-secondary'>
                {row.cls.replace('rounded-', '')}
              </span>
            </span>
          ))}
        </div>
      </div>
      {rows.map(row => (
        <div
          key={row.cls}
          className='flex items-center gap-12 border-t border-border-primary-light bg-bg-surface-1 px-16 py-8'
        >
          <span
            aria-hidden
            style={{ borderTopLeftRadius: row.value }}
            className='size-20 shrink-0 border-t-[1.5px] border-l-[1.5px] border-border-strong-primary'
          />
          <span className='flex w-[120px] shrink-0'>
            <InlineCodeSnippet code={row.cls} size='sm' />
          </span>
          <span className='w-[40px] shrink-0 font-mono text-xs text-text-secondary'>
            {label(row.value)}
          </span>
          <span className='min-w-0 flex-1 text-sm text-text-primary'>{row.use}</span>
        </div>
      ))}
    </div>
  );
}

RadiusScale.displayName = 'RadiusScale';

// Rspress injects markdown.globalComponents as default imports.
export default RadiusScale;
