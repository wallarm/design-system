import type { ReactNode } from 'react';

import { useDynamicToc } from '@rspress/core/theme-original';
import { useScrollSpy } from '@wallarm-org/design-system/hooks';
import { TableOfContents, TableOfContentsItem } from '@wallarm-org/design-system/TableOfContents';

// Sticky nav height plus breathing room: a heading counts as reached just below the nav.
const OFFSET = 88;

/**
 * The right-hand "On this page" column, drawn with the design system's TableOfContents over the
 * page's headings instead of the stock Rspress outline.
 */
export function DocsOutline({ children }: { children?: ReactNode }) {
  const headers = useDynamicToc();
  const ids = headers.map(h => h.id);
  const { activeId, scrollTo } = useScrollSpy({ ids, offset: OFFSET });
  if (headers.length === 0) return null;
  const top = Math.min(...headers.map(h => h.depth));
  return (
    <div className='rp-not-doc' data-slot='docs-outline'>
      <TableOfContents title='On this page' value={activeId} onValueChange={scrollTo}>
        {headers.map(h => (
          <TableOfContentsItem key={h.id} value={h.id} level={h.depth > top ? 2 : 1}>
            {h.text}
          </TableOfContentsItem>
        ))}
      </TableOfContents>
      {children}
    </div>
  );
}
