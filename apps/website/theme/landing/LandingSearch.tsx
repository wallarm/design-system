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
import { ArrowUpRight, FileText, Search as SearchIcon } from '@wallarm-org/design-system/icons';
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

// Mounted only while the dialog is open (SearchModal lazy-mounts its content), so the index
// is fetched on the first open, not on every page load.
function Results({ query }: { query: string }) {
  const navigate = useLinkNavigate();
  const { initialized, search } = useFullTextSearch();
  const [result, setResult] = useState<MatchResult>([]);

  // `search` is re-bound on every render and only becomes usable once `initialized` flips.
  // biome-ignore lint/correctness/useExhaustiveDependencies: depending on `search` would loop
  useEffect(() => {
    if (!initialized || !query) return setResult([]);
    let stale = false;
    search(query, LIMIT).then(r => {
      if (!stale) setResult(r);
    });
    return () => {
      stale = true;
    };
  }, [initialized, query]);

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
            {/^https?:/.test(link) ? <ArrowUpRight /> : <FileText />}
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
          <FileText />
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
  // The server can't know the platform; settle the hint after hydration.
  const [modKey, setModKey] = useState('Ctrl ');
  useEffect(() => {
    if (/Mac|iPhone|iPad/.test(navigator.userAgent)) setModKey('⌘');
  }, []);

  return (
    <SearchModal open={open} onOpenChange={setOpen} onQueryChange={setQuery}>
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
          <Results query={query} />
        </SearchModalBody>
        <SearchModalFooter />
      </SearchModalContent>
    </SearchModal>
  );
}
