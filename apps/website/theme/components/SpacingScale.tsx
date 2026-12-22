import { InlineCodeSnippet } from '@wallarm-org/design-system/CodeSnippet';

export interface SpacingStepGroup {
  /** The range as the guideline names it: Tight, Component, Layout. */
  title: string;
  /** The steps of the range, in pixels. */
  steps: number[];
}

export interface SpacingScaleProps {
  groups: SpacingStepGroup[];
}

/**
 * The spacing scale as bars: a row a step, the bar as wide as the step is, in real pixels.
 * Beside it the class suffix to write (a click copies it) and the value.
 */
export function SpacingScale({ groups }: SpacingScaleProps) {
  // The Markdown output keeps the scale as a list.
  if (import.meta.env.SSG_MD) {
    return (
      <ul>
        {groups.map(group => (
          <li key={group.title}>
            {group.title}: {group.steps.join(', ')}
          </li>
        ))}
      </ul>
    );
  }
  return (
    <div
      data-slot='spacing-scale'
      className='rp-not-doc overflow-hidden rounded-12 border border-border-primary-light bg-bg-surface-1'
    >
      {groups.map(group => (
        <div key={group.title} className='border-t border-border-primary-light first:border-t-0'>
          <div className='px-16 pt-12 pb-4 font-mono text-xs text-text-secondary'>
            {group.title.toLowerCase()}
          </div>
          <div className='flex flex-col pb-8'>
            {group.steps.map(step => (
              <div key={step} className='flex h-32 items-center gap-16 px-16'>
                <span className='flex w-[64px] shrink-0'>
                  <InlineCodeSnippet code={`p-${step}`} size='sm' />
                </span>
                <span className='w-[48px] shrink-0 font-mono text-xs text-text-secondary'>
                  {step}px
                </span>
                <span
                  aria-hidden
                  style={{ width: step }}
                  className='h-12 shrink-0 rounded-2 border border-border-info bg-bg-light-info'
                />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

SpacingScale.displayName = 'SpacingScale';

// Rspress injects markdown.globalComponents as default imports.
export default SpacingScale;
