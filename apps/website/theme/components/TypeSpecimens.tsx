import { Code, type CodeProps } from '@wallarm-org/design-system/Code';
import { InlineCodeSnippet } from '@wallarm-org/design-system/CodeSnippet';
import { Heading, type HeadingProps } from '@wallarm-org/design-system/Heading';
import { Text, type TextProps } from '@wallarm-org/design-system/Text';
import { cn } from '@wallarm-org/design-system/utils/cn';

export interface TypeSpecimen {
  /** The component the row is set with. */
  kind: 'heading' | 'text' | 'code';
  size: string;
  weight?: string;
  /** The words of the example: what the style is for. */
  sample: string;
  /** What to write, as code. */
  code: string;
  /** Size and line height, or the weight's value: `14 / 20`, `450`. */
  meta: string;
}

export interface TypeSpecimensProps {
  rows: TypeSpecimen[];
}

/** The air above and below a row grows with its line height, so a large title is not cramped. */
const air = (meta: string): string => {
  const line = Number(meta.split('/')[1]);
  if (line >= 36) return 'py-20';
  if (line >= 28) return 'py-16';
  if (line >= 24) return 'py-12';
  return 'py-8';
};

function Sample({ row }: { row: TypeSpecimen }) {
  if (row.kind === 'heading') {
    return (
      <Heading
        as='p'
        size={row.size as HeadingProps['size']}
        weight={(row.weight ?? 'medium') as HeadingProps['weight']}
        truncate
      >
        {row.sample}
      </Heading>
    );
  }
  if (row.kind === 'code') {
    return (
      <Code size={row.size as CodeProps['size']} truncate>
        {row.sample}
      </Code>
    );
  }
  return (
    <Text size={row.size as TextProps['size']} weight={row.weight as TextProps['weight']} truncate>
      {row.sample}
    </Text>
  );
}

/**
 * A type scale as examples: a row a style, set with the real component at its real size. The
 * example's words say what the style is for; beside it, what to write (a click copies it) and
 * the size over the line height.
 */
export function TypeSpecimens({ rows }: TypeSpecimensProps) {
  // The Markdown output keeps the scale as a list.
  if (import.meta.env.SSG_MD) {
    return (
      <ul>
        {rows.map(row => (
          <li key={row.code}>
            <code>{row.code}</code>: {row.meta}. {row.sample}
          </li>
        ))}
      </ul>
    );
  }
  return (
    <div
      data-slot='type-specimens'
      className='rp-not-doc overflow-hidden rounded-12 border border-border-primary-light bg-bg-surface-1'
    >
      {rows.map(row => (
        <div
          key={row.code}
          className={cn(
            'flex min-h-[48px] items-center gap-16 border-t border-border-primary-light px-16 first:border-t-0',
            air(row.meta),
          )}
        >
          <div className='min-w-0 flex-1 text-text-primary'>
            <Sample row={row} />
          </div>
          <span className='flex w-[232px] shrink-0 max-sm:w-[144px]'>
            <InlineCodeSnippet code={row.code} size='sm' className='max-w-full truncate' />
          </span>
          <span className='w-[56px] shrink-0 text-right font-mono text-xs text-text-secondary'>
            {row.meta}
          </span>
        </div>
      ))}
    </div>
  );
}

TypeSpecimens.displayName = 'TypeSpecimens';

// Rspress injects markdown.globalComponents as default imports.
export default TypeSpecimens;
