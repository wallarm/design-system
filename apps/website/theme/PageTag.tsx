import { Badge } from '@wallarm-org/design-system/Badge';
import { cn } from '@wallarm-org/design-system/utils/cn';

/**
 * The state of a page, shown beside its name in the left navigation and on its overview card.
 * Three short words, always lowercase and in mono:
 * - `new`: added in the latest releases. Set by the generator (scripts/render.ts), not here.
 * - `wip`: work in progress; the page is a draft and may change. The generator sets it on a
 *   component page that has no guide yet; other pages are marked by hand below.
 * - `old`: archived; kept for reference, no longer the way to do it.
 */
export type PageTagName = 'new' | 'wip' | 'old';

const COLORS = { new: 'blue', wip: 'amber', old: 'slate' } as const;

/**
 * Whole sections marked by hand. `new` never goes here: it comes from the release data.
 * - Brand is a first pass that waits for decisions from the design team (see its About page).
 * - Patterns and Templates are still being written; their overview pages are lists, not drafts,
 *   and stay unmarked.
 */
const SECTION_TAGS: [RegExp, PageTagName][] = [
  [/^\/brand(\/|$)/, 'wip'],
  [/^\/(patterns|templates)\/./, 'wip'],
];

/** Single pages marked by hand, by route. A page here wins over its section. */
const PAGE_TAGS: Record<string, PageTagName> = {};

/** Pages the owner has reviewed: they wear no tag, though their section is still a draft. */
const REVIEWED = new Set([
  '/brand/writing-style',
  '/patterns/attribute-display',
  '/patterns/attributes-outside-tables',
]);

const isTag = (tag: string | undefined): tag is PageTagName =>
  tag === 'new' || tag === 'wip' || tag === 'old';

/** The tag of a page: the one its sidebar entry carries, else the one set by hand above. */
export function pageTagOf(link: string | undefined, own?: string): PageTagName | undefined {
  if (isTag(own)) return own;
  if (!link) return undefined;
  const route = link.replace(/(\/index)?(\.html)?\/?$/, '');
  if (REVIEWED.has(route)) return undefined;
  return PAGE_TAGS[route] ?? SECTION_TAGS.find(([section]) => section.test(route))?.[1];
}

export function PageTag({ tag, className }: { tag: PageTagName; className?: string }) {
  return (
    <Badge
      size='small'
      type='secondary'
      color={COLORS[tag]}
      className={cn('font-mono lowercase', className)}
    >
      {tag}
    </Badge>
  );
}

PageTag.displayName = 'PageTag';
