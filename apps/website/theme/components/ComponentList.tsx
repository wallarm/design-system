import { type ReactNode, useState } from 'react';
import { withBase } from '@rspress/core/runtime';
import { Link } from '@rspress/core/theme-original';
import { Button } from '@wallarm-org/design-system/Button';
import { InlineCodeSnippet } from '@wallarm-org/design-system/CodeSnippet';

export interface ComponentListItem {
  name: string;
  /** Page of the component, when it has one. */
  href?: string;
}

export interface ComponentListProps {
  items: ComponentListItem[];
  /** How many to show before the rest fold behind a "+N more" button. */
  shown?: number;
  /** The Markdown line the generator emits; it is all the .md / llms output gets. */
  children: ReactNode;
}

/**
 * The components a guideline page uses, as a wrapping row of inline code snippets (linked where
 * the component has a page). A long list folds: the first few show, a ghost button reveals the
 * rest in place.
 */
export function ComponentList({ items, shown = 8, children }: ComponentListProps) {
  const [open, setOpen] = useState(false);
  // Truthy check: a boolean define in builds, a string env var under Rstest.
  if (import.meta.env.SSG_MD) return <>{children}</>;
  const hidden = items.length - shown;
  const visible = open || hidden <= 0 ? items : items.slice(0, shown);
  return (
    <div
      className='rp-not-doc flex flex-wrap items-center gap-x-6 gap-y-8'
      data-slot='component-list'
    >
      <span className='mr-2 text-sm font-medium text-text-primary'>Components</span>
      {visible.map(({ name, href }) =>
        href ? (
          <Link key={name} href={withBase(href)} className='inline-flex rounded-6 no-underline'>
            <InlineCodeSnippet
              code={name}
              size='sm'
              copyable={false}
              className='transition-colors hover:bg-states-primary-hover'
            />
          </Link>
        ) : (
          <InlineCodeSnippet key={name} code={name} size='sm' copyable={false} />
        ),
      )}
      {hidden > 0 && (
        <Button
          variant='ghost'
          color='neutral'
          size='small'
          aria-expanded={open}
          onClick={() => setOpen(v => !v)}
        >
          {open ? 'Show less' : `+${hidden} more`}
        </Button>
      )}
    </div>
  );
}

// Rspress injects markdown.globalComponents as default imports.
export default ComponentList;
