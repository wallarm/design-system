import { useState } from 'react';

import { Building, CircleDashed, Plus } from '../../../../icons';
import { AgentGlyph } from '../../AgentGlyph';
import { Button } from '../../Button';
import { Code } from '../../Code';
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
} from '../../Command';
import { EmptyState, EmptyStateDescription, EmptyStateMessage } from '../../EmptyState';
import { Kbd } from '../../Kbd';
import { Text } from '../../Text';

const recentItems = [
  { page: 'Attacks', product: 'Cloud WAF', date: '2 hours ago', href: '/attacks' },
  { page: 'Rules', product: 'Cloud WAF', date: '5 hours ago', href: '/rules' },
  {
    page: 'Endpoints',
    product: 'US East',
    dataPlane: true,
    productExtra: 'API Discovery',
    date: 'Yesterday',
    href: '/endpoints',
  },
  { page: 'Dashboards', product: 'Cloud WAF', date: '2 days ago', href: '/dashboards' },
  { page: 'Triggers', product: 'Cloud WAF', date: '3 days ago', href: '/triggers' },
];

const jumpToItems = [
  { name: 'Cloud WAF', href: '/cloud-waf' },
  { name: 'API Discovery', href: '/api-discovery' },
];

const filterRecent = (query: string) => {
  if (!query) return recentItems;
  return recentItems.filter(item => {
    const text = `${item.page} ${item.product} ${item.productExtra ?? ''}`.toLowerCase();
    return text.includes(query);
  });
};

const filterJumpTo = (query: string) => {
  if (!query) return jumpToItems;
  return jumpToItems.filter(item => item.name.toLowerCase().includes(query));
};

export const StoryCommand = () => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const lowerQuery = query.toLowerCase();

  const filteredRecent = filterRecent(lowerQuery);
  const filteredJumpTo = filterJumpTo(lowerQuery);
  const hasResults = filteredRecent.length > 0 || filteredJumpTo.length > 0 || !lowerQuery;

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      setQuery('');
    }
  };

  return (
    <Command open={open} onOpenChange={handleOpenChange} onQueryChange={setQuery}>
      <CommandTrigger asChild>
        <Button
          variant='ghost'
          size='small'
          color='neutral'
          className='gap-6 rounded-6 p-4'
          data-slot='top-header-search'
        >
          <Code size='s' color='secondary'>
            Search Wallarm
          </Code>
          <Kbd size='xsmall'>⌘ K</Kbd>
        </Button>
      </CommandTrigger>

      <CommandContent>
        <CommandInput placeholder='Search products, features, and more...' />

        {lowerQuery && !hasResults && (
          <CommandEmpty>
            <EmptyState type='no-results' className='pb-8'>
              <EmptyStateMessage>
                <EmptyStateDescription>No results</EmptyStateDescription>
              </EmptyStateMessage>
            </EmptyState>
          </CommandEmpty>
        )}

        <CommandBody>
          <CommandGroup>
            <CommandGroupLabel>
              <Text size='xs' color='secondary' weight='medium'>
                Quick actions
              </Text>
            </CommandGroupLabel>
            <CommandItem onSelect={() => {}}>
              <AgentGlyph agent='wally' size={20} />
              <Text size='sm'>Ask Wally</Text>
            </CommandItem>

            {!lowerQuery && (
              <>
                <CommandItem onSelect={() => {}}>
                  <Building className='!icon-md text-text-secondary' />
                  <Text size='sm'>Switch tenant</Text>
                </CommandItem>

                <CommandItem onSelect={() => {}}>
                  <Plus className='!icon-md text-text-secondary' />
                  <Text size='sm'>Create...</Text>
                </CommandItem>
              </>
            )}
          </CommandGroup>

          {filteredRecent.length > 0 && (
            <CommandGroup>
              <CommandGroupLabel>
                <Text size='xs' color='secondary' weight='medium'>
                  Recent
                </Text>
              </CommandGroupLabel>
              {filteredRecent.map(item => (
                <CommandItem key={`${item.page}-${item.product}`} onSelect={() => {}}>
                  <CircleDashed className='!icon-md shrink-0 text-text-primary' />
                  <Text size='sm' grow truncate>
                    {item.page}
                    <Text size='sm' color='secondary' inline>
                      {' '}
                      — {item.dataPlane ? `${item.productExtra} · ${item.product}` : item.product}
                    </Text>
                  </Text>
                  <span className='shrink-0'>
                    <Text size='xs' color='secondary'>
                      {item.date}
                    </Text>
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          {filteredJumpTo.length > 0 && (
            <CommandGroup>
              <CommandGroupLabel>
                <Text size='xs' color='secondary' weight='medium'>
                  Jump to
                </Text>
              </CommandGroupLabel>
              {filteredJumpTo.map(item => (
                <CommandItem key={item.href} onSelect={() => {}}>
                  <CircleDashed className='!icon-md shrink-0 text-text-primary' />
                  <Text size='sm'>{item.name}</Text>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
        </CommandBody>

        <CommandFooter />
      </CommandContent>
    </Command>
  );
};
