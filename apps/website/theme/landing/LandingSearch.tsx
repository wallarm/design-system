// The design system's SearchModal over Rspress's full-text index. Trigger: an icon with the shortcut beside it.
import { useEffect, useState } from 'react';
import {
  type DefaultMatchResult,
  type DefaultMatchResultItem,
  type MatchResult,
  useFullTextSearch,
  useLinkNavigate,
} from '@rspress/core/theme-original';
import { Button } from '@wallarm-org/design-system/Button';
import { Search as SearchIcon } from '@wallarm-org/design-system/icons';
import { Kbd } from '@wallarm-org/design-system/Kbd';
import {
  SearchModal,
  SearchModalBody,
  SearchModalContent,
  SearchModalEmpty,
  SearchModalFooter,
  SearchModalGroup,
  SearchModalGroupLabel,
  SearchModalInput,
  SearchModalItem,
  SearchModalTrigger,
} from '@wallarm-org/design-system/SearchModal';
import { Text } from '@wallarm-org/design-system/Text';
import { Tooltip, TooltipContent, TooltipTrigger } from '@wallarm-org/design-system/Tooltip';
import nav from '../../docs/_nav.json';
import { SectionIcon } from '../SectionIcon';

const LIMIT = 30;

// RenderType is an ambient const enum, which verbatimModuleSyntax can't read; compare its value.
const isDefault = (group: MatchResult[number]): group is DefaultMatchResult =>
  String(group.renderType) === 'default';

// Rspress's own results, regrouped by page so each page is one labelled group.
const byPage = (result: MatchResult): [string, DefaultMatchResultItem[]][] => {
  const pages = new Map<string, DefaultMatchResultItem[]>();
  for (const group of result.filter(isDefault)) {
    for (const item of group.result)
      pages.set(item.title, [...(pages.get(item.title) ?? []), item]);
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
  // `search` is re-bound on every render and only becomes usable once `initialized` flips.
  // biome-ignore lint/correctness/useExhaustiveDependencies: depending on `search` would loop
  useEffect(() => {
    if (initialized && search) onReady(search);
  }, [initialized]);
  return null;
}

function Results({ query, search }: { query: string; search: SearchFn | null }) {
  const navigate = useLinkNavigate();
  const [result, setResult] = useState<MatchResult>([]);
  const initialized = search !== null;

  useEffect(() => {
    if (!search || !query) return setResult([]);
    let stale = false;
    search(query, LIMIT).then(r => {
      if (!stale) setResult(r);
    });
    return () => {
      stale = true;
    };
  }, [search, query]);

  if (!query) {
    return (
      <SearchModalGroup>
        <SearchModalGroupLabel>
          <Text size='xs' color='secondary' weight='medium'>
            Sections
          </Text>
        </SearchModalGroupLabel>
        {nav.map(({ text, link }) => (
          <SearchModalItem key={link} onSelect={() => navigate(link)}>
            <SectionIcon link={link} />
            <Text size='sm'>{text}</Text>
          </SearchModalItem>
        ))}
      </SearchModalGroup>
    );
  }

  const pages = byPage(result);
  if (!pages.length) {
    return (
      <SearchModalGroup>
        <SearchModalEmpty>
          <Text size='sm' color='secondary'>
            {initialized ? `No results for “${query}”` : 'Loading the search index…'}
          </Text>
        </SearchModalEmpty>
      </SearchModalGroup>
    );
  }

  return pages.map(([page, items]) => (
    <SearchModalGroup key={page}>
      <SearchModalGroupLabel>
        <Text size='xs' color='secondary' weight='medium'>
          {page}
        </Text>
      </SearchModalGroupLabel>
      {items.map(item => (
        <SearchModalItem key={`${item.link}-${item.type}`} onSelect={() => navigate(item.link)}>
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
        </SearchModalItem>
      ))}
    </SearchModalGroup>
  ));
}

// Replaces the Rspress search (and the empty-state Sections that SearchSections patched into it)
// with the DS SearchModal over Rspress's own full-text index. SearchModal binds Cmd/Ctrl+K itself.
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
  // The server can't know the platform; settle the hint after hydration.
  const [modKey, setModKey] = useState('Ctrl ');
  useEffect(() => {
    if (/Mac|iPhone|iPad/.test(navigator.userAgent)) setModKey('⌘');
  }, []);

  return (
    <SearchModal open={open} onOpenChange={setOpen} onQueryChange={setQuery}>
      {wanted && <SearchIndex onReady={fn => setSearch(() => fn)} />}
      <Tooltip>
        <TooltipTrigger asChild>
          <SearchModalTrigger asChild>
            <Button variant='ghost' color='neutral' size='medium' aria-label='Search'>
              <SearchIcon />
              <span className='max-md:hidden'>
                <Kbd size='xsmall'>{modKey}K</Kbd>
              </span>
            </Button>
          </SearchModalTrigger>
        </TooltipTrigger>
        <TooltipContent>Search</TooltipContent>
      </Tooltip>
      <SearchModalContent>
        <SearchModalInput placeholder='Search the docs' />
        <SearchModalBody>
          <Results query={query} search={search} />
        </SearchModalBody>
        <SearchModalFooter />
      </SearchModalContent>
    </SearchModal>
  );
}
