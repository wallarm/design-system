import { type CSSProperties, useState } from 'react';
import { usePage, useSidebar, withBase } from '@rspress/core/runtime';
import { useLinkNavigate } from '@rspress/core/theme-original';
import { Badge } from '@wallarm-org/design-system/Badge';
import {
  NavPanelGroup,
  NavPanelGroupContent,
  NavPanelGroupItem,
  NavPanelGroupLabel,
  NavPanelItem,
} from '@wallarm-org/design-system/NavPanel';
import { SearchInput } from '@wallarm-org/design-system/SearchInput';
import { cn } from '@wallarm-org/design-system/utils/cn';

// The shapes of Rspress's sidebar data this site produces (see the generated _meta.json files).
interface Entry {
  text?: string;
  link?: string;
  tag?: string;
  collapsed?: boolean;
  items?: Entry[];
}

// Routes and sidebar links name the same page in a few spellings (.html, /index, trailing slash).
const page = (path: string) =>
  path
    .replace(/\.html$/, '')
    .replace(/\/index$/, '')
    .replace(/\/$/, '');

const sameRoute = (link: string | undefined, route: string) => !!link && page(link) === page(route);

const holds = (entry: Entry, route: string): boolean =>
  sameRoute(entry.link, route) || (entry.items ?? []).some(child => holds(child, route));

/** Keeps the entries whose label matches, and the groups that still hold one. */
function narrow(entries: Entry[], needle: string): Entry[] {
  if (!needle) return entries;
  return entries.flatMap(entry => {
    if (entry.items) {
      const items = narrow(entry.items, needle);
      return items.length > 0 ? [{ ...entry, items, collapsed: false }] : [];
    }
    return (entry.text ?? '').toLowerCase().includes(needle) ? [entry] : [];
  });
}

function Tag({ tag }: { tag?: string }) {
  if (!tag) return null;
  return (
    <Badge
      size='small'
      type='secondary'
      color='blue'
      className='pointer-events-none absolute top-1/2 right-8 -translate-y-1/2 font-mono lowercase'
    >
      {tag}
    </Badge>
  );
}

function Entries({ entries, route, top }: { entries: Entry[]; route: string; top: boolean }) {
  const navigate = useLinkNavigate();
  return entries.map(entry => {
    const key = `${entry.text}:${entry.link ?? ''}`;
    if (entry.items) {
      return (
        // Remounts when the page moves into or out of the group, so it opens for the active page.
        <NavPanelGroup
          key={`${key}:${holds(entry, route)}`}
          defaultExpanded={!entry.collapsed || holds(entry, route)}
        >
          {/* A top-level group's label stays pinned while its list scrolls under it. The solid
              backdrop is a wrapper of its own: the label's hover is a translucent overlay, and
              on the label itself it would let the rows underneath show through. The backdrop
              is 4px taller than the label on each side (and pulled back by as much, so the
              list keeps its rhythm): pinned, the label's hover never touches the line above. */}
          {top ? (
            <div className='sticky top-(--sidebar-pin) z-1 -my-4 flex flex-col bg-bg-page-bg py-4'>
              <NavPanelGroupLabel>{entry.text}</NavPanelGroupLabel>
            </div>
          ) : (
            <NavPanelGroupLabel>{entry.text}</NavPanelGroupLabel>
          )}
          <NavPanelGroupContent>
            <Entries entries={entry.items} route={route} top={false} />
          </NavPanelGroupContent>
        </NavPanelGroup>
      );
    }
    if (!entry.link) return null;
    const Item = top ? NavPanelItem : NavPanelGroupItem;
    const { link } = entry;
    return (
      // A plain anchor with client-side navigation: the items' `asChild` cannot take a Link (it
      // hands Slot two children).
      <div key={key} className='relative flex flex-col'>
        <Item
          href={withBase(link)}
          active={sameRoute(link, route)}
          className={entry.tag ? 'pr-48' : undefined}
          onClick={event => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
            event.preventDefault();
            navigate(link);
          }}
        >
          {entry.text}
        </Item>
        {/* Beside the link, not inside it: the item wraps its label in a paragraph. */}
        <Tag tag={entry.tag} />
      </div>
    );
  });
}

/**
 * The left-hand navigation, built from the design system's NavPanel parts over Rspress's sidebar
 * data: neutral active item, overlay hovers, 14px regular labels. In Components a search field
 * above the list narrows it as you type.
 */
export function Sidebar() {
  const data = useSidebar() as Entry[];
  const { routePath } = usePage().page;
  const [query, setQuery] = useState('');
  const searchable = routePath.startsWith('/components/');
  const entries = narrow(data, searchable ? query.trim().toLowerCase() : '');
  return (
    <nav
      aria-label='Section navigation'
      data-slot='docs-sidebar'
      className={cn('rp-not-doc flex flex-col gap-2', !searchable && 'pt-8')}
      // Where pinned group labels stop: under the search field when there is one.
      style={{ '--sidebar-pin': searchable ? '52px' : '0px' } as CSSProperties}
    >
      {searchable && (
        <div className='sticky top-0 z-2 bg-bg-page-bg py-8'>
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder='Find a component'
            aria-label='Find a component'
          />
        </div>
      )}
      <Entries entries={entries} route={routePath} top />
      {entries.length === 0 && (
        <p className='m-0 px-8 py-16 text-sm text-text-secondary'>No component matches.</p>
      )}
    </nav>
  );
}
