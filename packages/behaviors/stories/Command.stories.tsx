import { type MouseEvent, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type { ListAnnouncement } from '@wallarm-org/behaviors';
import {
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandList,
  CommandRoot,
} from '@wallarm-org/behaviors/react';
import { ArrowDown, ArrowUp, CornerDownLeft, Search } from './icons';

const meta = {
  title: 'Behaviors/Primitives/Command',
  component: CommandRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof CommandRoot>;

export default meta;

const PAGES = [
  { value: 'scanner', label: 'Scanner' },
  { value: 'waf', label: 'Cloud WAF' },
  { value: 'api', label: 'API Security' },
  { value: 'billing', label: 'Billing', disabled: true },
];
const DOCS = [
  { value: 'docs-rules', label: 'Writing rules', href: '#rules' },
  { value: 'docs-api', label: 'API reference', href: '#api' },
];

const matches = (query: string) => (entry: { label: string }) =>
  entry.label.toLowerCase().includes(query.trim().toLowerCase());

/** Type `waf`: only Cloud WAF stays, and it is highlighted. Clear the field and press Down Arrow: the highlight skips Billing, which is disabled, and wraps from API reference back to Scanner. Type `zz` to see No results. */
export const Basic: StoryFn<typeof meta> = () => {
  const [query, setQuery] = useState('');
  const pages = PAGES.filter(matches(query));
  const docs = DOCS.filter(matches(query));

  return (
    <CommandRoot data-testid='command' query={query} onQueryChange={setQuery}>
      <div>
        <Search />
        <CommandInput aria-label='Search' placeholder='Search…' />
      </div>
      <CommandList>
        {pages.length ? (
          <CommandGroup>
            <CommandGroupLabel>Pages</CommandGroupLabel>
            {pages.map(page => (
              <CommandItem key={page.value} value={page.value} disabled={page.disabled}>
                {page.label}
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}
        {docs.length ? (
          <CommandGroup>
            <CommandGroupLabel>Docs</CommandGroupLabel>
            {docs.map(doc => (
              <CommandItem key={doc.value} value={doc.value} asChild>
                <a href={doc.href}>{doc.label}</a>
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}
        {pages.length || docs.length ? null : <CommandEmpty>No results</CommandEmpty>}
      </CommandList>
      <div>
        <span>
          <kbd>
            <ArrowUp />
          </kbd>
          <kbd>
            <ArrowDown />
          </kbd>
          to navigate
        </span>
        <span>
          <kbd>
            <CornerDownLeft />
          </kbd>
          to select
        </span>
      </div>
    </CommandRoot>
  );
};

/** Each item runs its own `onClick`. Press Down Arrow, then Enter: Ran shows Cloud WAF and focus stays in the field. A click runs an item the same way. */
export const RunItem: StoryFn<typeof meta> = () => {
  const [ran, setRan] = useState('nothing');

  const handleRun = (event: MouseEvent<HTMLElement>) =>
    setRan(event.currentTarget.textContent ?? '');

  return (
    <>
      <output data-testid='command-ran'>Ran: {ran}</output>
      <CommandRoot data-testid='command'>
        <div>
          <Search />
          <CommandInput aria-label='Search actions' placeholder='Search…' />
        </div>
        <CommandList>
          {PAGES.map(page => (
            <CommandItem
              key={page.value}
              value={page.value}
              disabled={page.disabled}
              onClick={handleRun}
            >
              {page.label}
            </CommandItem>
          ))}
        </CommandList>
      </CommandRoot>
    </>
  );
};

/** `autoHighlight={false}`: nothing is highlighted, so Enter does nothing. Press Down Arrow to highlight Scanner. */
export const NoAutoHighlight: StoryFn<typeof meta> = () => (
  <CommandRoot data-testid='command' autoHighlight={false}>
    <div>
      <Search />
      <CommandInput aria-label='Search pages' placeholder='Search…' />
    </div>
    <CommandList>
      {PAGES.map(page => (
        <CommandItem key={page.value} value={page.value} disabled={page.disabled}>
          {page.label}
        </CommandItem>
      ))}
    </CommandList>
  </CommandRoot>
);

/** `loop={false}`: press Down Arrow until API Security, then once more: the highlight stays there. Up Arrow on Scanner stays on Scanner. */
export const NoLoop: StoryFn<typeof meta> = () => (
  <CommandRoot data-testid='command' loop={false}>
    <div>
      <Search />
      <CommandInput aria-label='Search pages' placeholder='Search…' />
    </div>
    <CommandList>
      {PAGES.map(page => (
        <CommandItem key={page.value} value={page.value} disabled={page.disabled}>
          {page.label}
        </CommandItem>
      ))}
    </CommandList>
  </CommandRoot>
);

const says = (change: ListAnnouncement) =>
  change.type === 'results' && !change.loading
    ? `${change.count} ${change.count === 1 ? 'page' : 'pages'} found`
    : undefined;

/** The highlight starts on API Security (`defaultValue`), not the first item. Type `s`: once typing pauses, a screen reader hears "2 pages found", the story's `announcement`, instead of "2 results". */
export const Highlight: StoryFn<typeof meta> = () => {
  const [query, setQuery] = useState('');
  const pages = PAGES.filter(matches(query));

  return (
    <CommandRoot
      data-testid='command'
      query={query}
      onQueryChange={setQuery}
      defaultValue='api'
      announcement={says}
    >
      <div>
        <Search />
        <CommandInput aria-label='Search pages' placeholder='Search…' />
      </div>
      <CommandList>
        {pages.map(page => (
          <CommandItem key={page.value} value={page.value} disabled={page.disabled}>
            {page.label}
          </CommandItem>
        ))}
        {pages.length ? null : <CommandEmpty>No pages</CommandEmpty>}
      </CommandList>
    </CommandRoot>
  );
};

const RULES = Array.from({ length: 60 }, (_, index) => ({
  value: `rule-${index + 1}`,
  label: `Rule ${index + 1}`,
}));
const PAGE = 20;

/** Results paged like a server's: 20 load at first. Press Down Arrow to the last one, or scroll to the end: `onLoadMore` asks for 20 more, the list shows Loading (`status`, `aria-busy`) and they arrive. Each item has an `index`, so `aria-posinset` and `aria-setsize` (the root's `count`, 60) say where it is in all the results. The line above reads the highlight `onValueChange` reports, with its reason and index. */
export const LoadMore: StoryFn<typeof meta> = () => {
  const [query, setQuery] = useState('');
  const [shown, setShown] = useState(PAGE);
  const [status, setStatus] = useState<'idle' | 'loading'>('idle');
  const [moved, setMoved] = useState('none');
  const results = RULES.filter(matches(query));
  const handleLoadMore = () => {
    setStatus('loading');
    setTimeout(() => {
      setShown(count => count + PAGE);
      setStatus('idle');
    }, 600);
  };
  const handleValueChange = (value: string | null, details: { reason: string; index: number }) =>
    setMoved(`${value} (${details.reason}, index ${details.index})`);

  return (
    <>
      <output data-testid='command-highlight'>highlight: {moved}</output>
      <CommandRoot
        data-testid='command'
        query={query}
        onQueryChange={setQuery}
        onValueChange={handleValueChange}
        status={status}
        count={results.length}
        onLoadMore={shown < results.length ? handleLoadMore : undefined}
      >
        <div>
          <Search />
          <CommandInput aria-label='Search rules' placeholder='Search rules…' />
        </div>
        <CommandList>
          {results.slice(0, shown).map((rule, index) => (
            <CommandItem key={rule.value} value={rule.value} index={index}>
              {rule.label}
            </CommandItem>
          ))}
          {results.length ? null : <CommandEmpty>No results</CommandEmpty>}
        </CommandList>
        {status === 'loading' ? <p>Loading…</p> : null}
      </CommandRoot>
    </>
  );
};
