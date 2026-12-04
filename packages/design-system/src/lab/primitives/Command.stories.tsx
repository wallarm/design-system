import { useState } from 'react';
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

const meta = {
  title: 'Behaviors Lab/Primitives/Command',
  component: CommandRoot,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Unstyled Command primitive on the behaviors kernel: a `role="combobox"` field over an always-open listbox. Focus stays in the field; ArrowUp/ArrowDown move the highlight over the enabled options (wrapping with `loop`, named by `aria-activedescendant`), Enter clicks the highlighted option, a pointer move highlights without scrolling. With `autoHighlight` (the default) the first enabled option is highlighted whenever the list or the query changes. Escape, Home/End and PageUp/PageDown stay with the field. Filtering is the consumer’s: mirror `query` and render the matches. Utility classes are only for readability.',
      },
    },
  },
} satisfies Meta<typeof CommandRoot>;

export default meta;

const fieldClass =
  'w-full rounded-8 border border-border-primary px-12 py-6 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus-primary';
const itemClass =
  'flex w-full cursor-default rounded-4 px-8 py-6 text-left data-[highlighted]:bg-states-primary-active data-[disabled]:opacity-50';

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

const matches = (query: string) => (item: { label: string }) =>
  item.label.toLowerCase().includes(query.trim().toLowerCase());

export const Basic: StoryFn<typeof meta> = () => {
  const [query, setQuery] = useState('');
  const pages = PAGES.filter(matches(query));
  const docs = DOCS.filter(matches(query));

  return (
    <CommandRoot
      data-testid='command'
      query={query}
      onQueryChange={setQuery}
      className='flex w-300 flex-col gap-8'
    >
      <CommandInput aria-label='Search' placeholder='Search…' className={fieldClass} />
      <CommandList className='flex max-h-240 flex-col gap-4 overflow-auto'>
        {pages.length ? (
          <CommandGroup>
            <CommandGroupLabel className='px-8 text-xs text-text-secondary'>
              Pages
            </CommandGroupLabel>
            {pages.map(page => (
              <CommandItem
                key={page.value}
                value={page.value}
                disabled={page.disabled}
                className={itemClass}
              >
                {page.label}
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}
        {docs.length ? (
          <CommandGroup>
            <CommandGroupLabel className='px-8 text-xs text-text-secondary'>Docs</CommandGroupLabel>
            {docs.map(doc => (
              <CommandItem key={doc.value} value={doc.value} asChild className={itemClass}>
                <a href={doc.href}>{doc.label}</a>
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}
        {pages.length || docs.length ? null : (
          <CommandEmpty className='text-text-secondary not-empty:px-8 not-empty:py-6'>
            No results
          </CommandEmpty>
        )}
      </CommandList>
    </CommandRoot>
  );
};
