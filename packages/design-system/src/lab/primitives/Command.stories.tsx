import { type MouseEvent, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandList,
  CommandRoot,
} from '@wallarm-org/behaviors/react';
import { ArrowDown, ArrowUp, CornerDownLeft, Search } from '../../icons';
import {
  cn,
  commandFooterRecipe,
  commandGroupLabelRecipe,
  commandInputRowRecipe,
  commandListRecipe,
  commandPanelRecipe,
  kbdRecipe,
} from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/Command',
  component: CommandRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof CommandRoot>;

export default meta;

// The DS SearchModal look from its recipes, laid in the page instead of a dialog. The DS item
// reads an `active` prop; here the primitive's `data-highlighted` and `data-disabled` drive the
// same tokens.
const panel = cn(commandPanelRecipe(), 'max-w-full');
const inputRow = commandInputRowRecipe();
const searchIcon = 'shrink-0 text-text-secondary !icon-md';
const field = cn(
  'h-48 flex-1 bg-transparent text-base text-text-primary',
  'outline-none placeholder:text-text-hint',
);
const list = cn(commandListRecipe(), 'max-h-320');
const group = '[&:not(:first-child)]:mt-4';
const groupLabel = cn(commandGroupLabelRecipe(), 'text-xs font-medium text-text-secondary');
// Not `commandItemRecipe`: its `active: false` adds a hover fill, and here the pointer already
// moves the highlight. These are its tokens, keyed on the primitive's attributes.
const item = cn(
  'flex w-full cursor-pointer items-center gap-8 rounded-6 px-8 py-6',
  'text-start text-sm text-text-primary no-underline transition-colors',
  'data-highlighted:bg-states-primary-hover data-disabled:cursor-not-allowed data-disabled:opacity-50',
);
const empty = 'p-8 text-sm text-text-secondary';
const footer = commandFooterRecipe();
const hint = 'inline-flex items-center gap-4 text-xs text-text-secondary';
const key = kbdRecipe({ size: 'xsmall' });
const keyIcon = '!icon-xs';
const note = 'mb-8 text-sm text-text-secondary';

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
    <CommandRoot data-testid='command' query={query} onQueryChange={setQuery} className={panel}>
      <div className={inputRow}>
        <Search className={searchIcon} />
        <CommandInput aria-label='Search' placeholder='Search…' className={field} />
      </div>
      <CommandList className={list}>
        {pages.length ? (
          <CommandGroup className={group}>
            <CommandGroupLabel className={groupLabel}>Pages</CommandGroupLabel>
            {pages.map(page => (
              <CommandItem
                key={page.value}
                value={page.value}
                disabled={page.disabled}
                className={item}
              >
                {page.label}
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}
        {docs.length ? (
          <CommandGroup className={group}>
            <CommandGroupLabel className={groupLabel}>Docs</CommandGroupLabel>
            {docs.map(doc => (
              <CommandItem key={doc.value} value={doc.value} asChild className={item}>
                <a href={doc.href}>{doc.label}</a>
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}
        {pages.length || docs.length ? null : (
          <CommandEmpty className={empty}>No results</CommandEmpty>
        )}
      </CommandList>
      <div className={footer}>
        <span className={hint}>
          <kbd className={key}>
            <ArrowUp className={keyIcon} />
          </kbd>
          <kbd className={key}>
            <ArrowDown className={keyIcon} />
          </kbd>
          to navigate
        </span>
        <span className={hint}>
          <kbd className={key}>
            <CornerDownLeft className={keyIcon} />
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
    <div>
      <p data-testid='command-ran' className={note}>
        Ran: {ran}
      </p>
      <CommandRoot data-testid='command' className={panel}>
        <div className={inputRow}>
          <Search className={searchIcon} />
          <CommandInput aria-label='Search actions' placeholder='Search…' className={field} />
        </div>
        <CommandList className={list}>
          {PAGES.map(page => (
            <CommandItem
              key={page.value}
              value={page.value}
              disabled={page.disabled}
              onClick={handleRun}
              className={item}
            >
              {page.label}
            </CommandItem>
          ))}
        </CommandList>
      </CommandRoot>
    </div>
  );
};

/** `autoHighlight={false}`: nothing is highlighted, so Enter does nothing. Press Down Arrow to highlight Scanner. */
export const NoAutoHighlight: StoryFn<typeof meta> = () => (
  <CommandRoot data-testid='command' autoHighlight={false} className={panel}>
    <div className={inputRow}>
      <Search className={searchIcon} />
      <CommandInput aria-label='Search pages' placeholder='Search…' className={field} />
    </div>
    <CommandList className={list}>
      {PAGES.map(page => (
        <CommandItem key={page.value} value={page.value} disabled={page.disabled} className={item}>
          {page.label}
        </CommandItem>
      ))}
    </CommandList>
  </CommandRoot>
);

/** `loop={false}`: press Down Arrow until API Security, then once more: the highlight stays there. Up Arrow on Scanner stays on Scanner. */
export const NoLoop: StoryFn<typeof meta> = () => (
  <CommandRoot data-testid='command' loop={false} className={panel}>
    <div className={inputRow}>
      <Search className={searchIcon} />
      <CommandInput aria-label='Search pages' placeholder='Search…' className={field} />
    </div>
    <CommandList className={list}>
      {PAGES.map(page => (
        <CommandItem key={page.value} value={page.value} disabled={page.disabled} className={item}>
          {page.label}
        </CommandItem>
      ))}
    </CommandList>
  </CommandRoot>
);
