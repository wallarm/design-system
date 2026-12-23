// The design system's Command over Rspress's full-text index. Trigger: an icon with the shortcut beside it.
import { useEffect, useEffectEvent, useState, useSyncExternalStore } from 'react';

import {
  type DefaultMatchResult,
  type DefaultMatchResultItem,
  type MatchResult,
  useFullTextSearch,
  useLinkNavigate,
} from '@rspress/core/theme-original';
import { Button } from '@wallarm-org/design-system/Button';
import {
  Command,
  CommandBody,
  CommandContent,
  CommandEmpty,
  CommandFooter,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandTrigger,
} from '@wallarm-org/design-system/Command';
import { Search as SearchIcon } from '@wallarm-org/design-system/icons';
import { Kbd } from '@wallarm-org/design-system/Kbd';
import { Text } from '@wallarm-org/design-system/Text';
import { Tooltip, TooltipContent, TooltipTrigger } from '@wallarm-org/design-system/Tooltip';

import nav from '../../docs/_nav.json';
import { SectionIcon } from '../SectionIcon';

const LIMIT = 30;

// The platform never changes during a visit: read, never watched.
const noSubscription = () => () => {};
const platformModKey = () => (/Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘' : 'Ctrl ');
// The server can't know the platform; the hint settles after hydration.
const modKeyOnServer = () => 'Ctrl ';

// RenderType is an ambient const enum, which verbatimModuleSyntax can't read; compare its value.
const isDefault = (group: MatchResult[number]): group is DefaultMatchResult =>
  String(group.renderType) === 'default';

// Rspress's own results, regrouped by page so each page is one labelled group.
const byPage = (result: MatchResult): [string, DefaultMatchResultItem[]][] => {
  const pages = new Map<string, DefaultMatchResultItem[]>();
  for (const group of result.filter(isDefault)) {
    for (const item of group.result) {
      pages.set(item.title, [...(pages.get(item.title) ?? []), item]);
    }
  }
  return [...pages];
};

type SearchFn = (keyword: string, limit?: number) => Promise<MatchResult>;

/** The dialog's entrance (300ms) plus a little air: the index is not built while it plays. */
const AFTER_ENTRANCE = 350;

/**
 * Holds Rspress's full-text index. Building it blocks the page for a few hundred milliseconds,
 * and the hook builds a new one every time it mounts, so it lives here, outside the dialog:
 * mounted once, after the first open, and kept for the rest of the visit.
 */
function SearchIndex({ onReady }: { onReady: (search: SearchFn) => void }) {
  const { initialized, search } = useFullTextSearch();
  // `search` is re-bound on every render and only becomes usable once `initialized` flips, so
  // the latest one is handed over from an effect event that only `initialized` triggers.
  const ready = useEffectEvent(() => {
    if (search) onReady(search);
  });
  useEffect(() => {
    if (initialized) ready();
  }, [initialized]);
  return null;
}

function Results({ query, search }: { query: string; search: SearchFn | null }) {
  const navigate = useLinkNavigate();
  const [result, setResult] = useState<MatchResult>([]);
  const initialized = search !== null;

  useEffect(() => {
    if (!search || !query) return;
    let stale = false;
    search(query, LIMIT).then(
      r => {
        if (!stale) setResult(r);
      },
      (error: unknown) => {
        // A failed search reads as no results; the previous query's results must not linger.
        if (!stale) setResult([]);
        console.error('Search failed', error);
      },
    );
    return () => {
      stale = true;
    };
  }, [search, query]);

  if (!query) {
    return (
      <CommandGroup>
        <CommandGroupLabel>
          <Text size='xs' color='secondary' weight='medium'>
            Sections
          </Text>
        </CommandGroupLabel>
        {nav.map(({ text, link }) => (
          <CommandItem key={link} onSelect={() => navigate(link)}>
            <SectionIcon link={link} />
            <Text size='sm'>{text}</Text>
          </CommandItem>
        ))}
      </CommandGroup>
    );
  }

  const pages = byPage(result);
  if (!pages.length) {
    return (
      <CommandGroup>
        <CommandEmpty>
          <Text size='sm' color='secondary'>
            {initialized ? `No results for “${query}”` : 'Loading the search index…'}
          </Text>
        </CommandEmpty>
      </CommandGroup>
    );
  }

  return pages.map(([page, items]) => (
    <CommandGroup key={page}>
      <CommandGroupLabel>
        <Text size='xs' color='secondary' weight='medium'>
          {page}
        </Text>
      </CommandGroupLabel>
      {items.map(item => (
        <CommandItem key={`${item.link}-${item.type}`} onSelect={() => navigate(item.link)}>
          <SectionIcon link={item.link} />
          <span className='flex min-w-0 flex-col'>
            <Text size='sm' truncate>
              {item.type === 'title' ? item.title : item.header}
            </Text>
            {item.type === 'content' && (
              <Text size='xs' color='secondary' truncate>
                {item.statement}
              </Text>
            )}
          </span>
        </CommandItem>
      ))}
    </CommandGroup>
  ));
}

// Replaces the Rspress search (and the empty-state Sections that SearchSections patched into it)
// with the DS Command over Rspress's own full-text index. Command binds Cmd/Ctrl+K itself.
export function LandingSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  // The index is wanted from the first open, once the dialog's entrance has played.
  const [wanted, setWanted] = useState(false);
  const [search, setSearch] = useState<SearchFn | null>(null);
  useEffect(() => {
    if (!open || wanted) return;
    const timer = window.setTimeout(() => setWanted(true), AFTER_ENTRANCE);
    return () => window.clearTimeout(timer);
  }, [open, wanted]);
  const modKey = useSyncExternalStore(noSubscription, platformModKey, modKeyOnServer);

  return (
    <Command open={open} onOpenChange={setOpen} onQueryChange={setQuery}>
      {wanted && <SearchIndex onReady={fn => setSearch(() => fn)} />}
      <Tooltip>
        <TooltipTrigger asChild>
          <CommandTrigger asChild>
            <Button variant='ghost' color='neutral' size='medium' aria-label='Search'>
              <SearchIcon />
              <span className='max-md:hidden'>
                <Kbd size='xsmall'>{modKey}K</Kbd>
              </span>
            </Button>
          </CommandTrigger>
        </TooltipTrigger>
        <TooltipContent>Search</TooltipContent>
      </Tooltip>
      <CommandContent>
        <CommandInput placeholder='Search the docs' />
        <CommandBody>
          {/* Remounted when the query is cleared, so a new query starts from no results. */}
          <Results key={query ? 'query' : 'sections'} query={query} search={search} />
        </CommandBody>
        <CommandFooter />
      </CommandContent>
    </Command>
  );
}
