import { type ReactNode, useCallback, useMemo, useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { AgentGlyph } from '../../../components/AgentGlyph';
import { Button } from '../../../components/Button';
import { Kbd } from '../../../components/Kbd';
import { VStack } from '../../../components/Stack';
import { Text } from '../../../components/Text';
import {
  ChevronRight,
  Clock,
  Compass,
  Globe,
  History,
  Layers,
  Plus,
  Search,
  Settings,
  Shield,
  Users,
  Zap,
} from '../../../icons';
import * as DS from '../../../index';
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '../Drawer';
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
  type CommandItemSelectDetails,
  CommandTrigger,
} from './index';

const DESCRIPTION = [
  'The lab Command (behaviors `dialog` and `command` primitives) above, the DS `Command` story below, each closed until its trigger or Cmd/Ctrl+K opens it (the hotkey opens both halves).',
  'Look and behavior are meant to be the same: the input takes focus, the arrows move the highlight and wrap, Enter runs the highlighted row, Escape, the backdrop, the ESC button and a row press close it and return focus.',
  'What differs: the first row is shown highlighted on open (SM-B1), the pointer highlights only when it moves (SM-B2) and never scrolls (SM-B13), rows leave the Tab order (S2), the hotkey works on other layouts and with Caps Lock (SM-B5) and uncontrolled (SM-B6), the query resets through `onQueryChange` on each open (SM-B4), a disabled link does not navigate (SM-B8), the dialog is named “Search” (SM-B7), and the box stays above its backdrop inside a Drawer (InDrawer, SM-B12).',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Command',
  component: Command,
  subcomponents: {
    CommandTrigger,
    CommandContent,
    CommandInput,
    CommandBody,
    CommandGroup,
    CommandGroupLabel,
    CommandItem,
    CommandEmpty,
    CommandFooter,
  },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof Command>;

export default meta;

type Story = StoryFn<typeof meta>;

const label = 'text-xs text-text-secondary mb-8';
const noop = () => undefined;
const MOD = typeof navigator !== 'undefined' && /Mac/i.test(navigator.userAgent) ? '⌘' : 'Ctrl+';
const PLACEHOLDER = 'Search products, features, and more…';

interface NavItem {
  id: string;
  label: string;
  icon: ReactNode;
  section?: string;
}

const RECENT_ITEMS: (NavItem & { date: string })[] = [
  { id: 'recent-1', label: 'Attack Rechecker — Scanner', date: '2m ago' },
  { id: 'recent-2', label: 'API Discovery — API Security', date: '15m ago' },
  { id: 'recent-3', label: 'Rules — Cloud WAF', date: '1h ago' },
  { id: 'recent-4', label: 'Dashboards — Platform', date: '3h ago' },
  { id: 'recent-5', label: 'Integrations — Settings', date: 'Yesterday' },
].map(item => ({ ...item, icon: <History className='!icon-md text-text-primary' /> }));

const JUMP_TO_ITEMS: NavItem[] = [
  { id: 'nav-scanner', label: 'Scanner', icon: <Search className='!icon-md text-text-primary' /> },
  {
    id: 'nav-api-security',
    label: 'API Security',
    icon: <Shield className='!icon-md text-text-primary' />,
  },
  {
    id: 'nav-cloud-waf',
    label: 'Cloud WAF',
    icon: <Globe className='!icon-md text-text-primary' />,
  },
  {
    id: 'nav-dashboards',
    label: 'Dashboards',
    icon: <Layers className='!icon-md text-text-primary' />,
  },
  {
    id: 'nav-settings',
    label: 'Settings',
    icon: <Settings className='!icon-md text-text-primary' />,
  },
  {
    id: 'nav-connectors',
    label: 'Connectors',
    icon: <Zap className='!icon-md text-text-primary' />,
  },
  {
    id: 'nav-audit-log',
    label: 'Audit Log',
    icon: <Clock className='!icon-md text-text-primary' />,
  },
  {
    id: 'nav-users',
    label: 'Users & Roles',
    icon: <Users className='!icon-md text-text-primary' />,
  },
];

const CREATE_ITEMS: NavItem[] = [
  {
    id: 'create-rule',
    label: 'Rule',
    icon: <Shield className='!icon-md text-text-primary' />,
    section: 'Cloud WAF',
  },
  {
    id: 'create-trigger',
    label: 'Trigger',
    icon: <Zap className='!icon-md text-text-primary' />,
    section: 'Cloud WAF',
  },
  {
    id: 'create-app',
    label: 'Application',
    icon: <Globe className='!icon-md text-text-primary' />,
    section: 'Scanner',
  },
  {
    id: 'create-scope',
    label: 'Scan scope',
    icon: <Compass className='!icon-md text-text-primary' />,
    section: 'Scanner',
  },
  {
    id: 'create-connector',
    label: 'Connector',
    icon: <Zap className='!icon-md text-text-primary' />,
    section: 'Integrations',
  },
];

const FEATURES: NavItem[] = Array.from({ length: 30 }, (_, i) => ({
  id: `item-${i}`,
  label: `Feature ${i + 1}`,
  icon: <Compass className='!icon-md text-text-primary' />,
}));

const ACTIONS: NavItem[] = [
  { id: 'ask-wally', label: 'Ask Wally', icon: <AgentGlyph agent='wally' size={20} /> },
  { id: 'switch-tenant', label: 'Switch tenant', icon: <Users className='!icon-md' /> },
  { id: 'create', label: 'Create…', icon: <Plus className='!icon-md' /> },
];

function filterItems<T extends NavItem>(items: T[], query: string): T[] {
  if (!query) return items;
  const q = query.toLowerCase();
  return items.filter(item => item.label.toLowerCase().includes(q));
}

function groupBySection(items: NavItem[]): [string, NavItem[]][] {
  const map = new Map<string, NavItem[]>();
  for (const item of items) {
    const key = item.section ?? 'Other';
    map.set(key, [...(map.get(key) ?? []), item]);
  }
  return [...map.entries()];
}

// The DS stories' SearchTriggerButton, inlined in each story (no wrapper component).

interface DsNavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  section?: string;
}

function dsFilterItems<T extends DsNavItem>(items: T[], query: string): T[] {
  if (!query) return items;
  const q = query.toLowerCase();
  return items.filter(item => item.label.toLowerCase().includes(q));
}

const DS_RECENT_ITEMS: (DsNavItem & { date: string })[] = [
  {
    id: 'recent-1',
    label: 'Attack Rechecker \u2014 Scanner',
    icon: <History className='!icon-md text-text-primary' />,
    date: '2m ago',
  },
  {
    id: 'recent-2',
    label: 'API Discovery \u2014 API Security',
    icon: <History className='!icon-md text-text-primary' />,
    date: '15m ago',
  },
  {
    id: 'recent-3',
    label: 'Rules \u2014 Cloud WAF',
    icon: <History className='!icon-md text-text-primary' />,
    date: '1h ago',
  },
  {
    id: 'recent-4',
    label: 'Dashboards \u2014 Platform',
    icon: <History className='!icon-md text-text-primary' />,
    date: '3h ago',
  },
  {
    id: 'recent-5',
    label: 'Integrations \u2014 Settings',
    icon: <History className='!icon-md text-text-primary' />,
    date: 'Yesterday',
  },
];

const DS_JUMP_TO_ITEMS: DsNavItem[] = [
  { id: 'nav-scanner', label: 'Scanner', icon: <Search className='!icon-md text-text-primary' /> },
  {
    id: 'nav-api-security',
    label: 'API Security',
    icon: <Shield className='!icon-md text-text-primary' />,
  },
  {
    id: 'nav-cloud-waf',
    label: 'Cloud WAF',
    icon: <Globe className='!icon-md text-text-primary' />,
  },
  {
    id: 'nav-dashboards',
    label: 'Dashboards',
    icon: <Layers className='!icon-md text-text-primary' />,
  },
  {
    id: 'nav-settings',
    label: 'Settings',
    icon: <Settings className='!icon-md text-text-primary' />,
  },
  {
    id: 'nav-connectors',
    label: 'Connectors',
    icon: <Zap className='!icon-md text-text-primary' />,
  },
  {
    id: 'nav-audit-log',
    label: 'Audit Log',
    icon: <Clock className='!icon-md text-text-primary' />,
  },
  {
    id: 'nav-users',
    label: 'Users & Roles',
    icon: <Users className='!icon-md text-text-primary' />,
  },
];

/** The full palette with recent history; the reopened list starts unfiltered (SM-B4). */
export const Basic: Story = () => {
  const [query, setQuery] = useState('');
  const filteredRecents = filterItems(RECENT_ITEMS, query);
  const filteredJumpTo = filterItems(JUMP_TO_ITEMS, query);
  const hasResults = filteredRecents.length > 0 || filteredJumpTo.length > 0;
  // DS: Basic (from components/Command/Command.stories.tsx)
  const [open, setOpen] = useState(false);
  const [dsQuery, setDsQuery] = useState('');
  const dsFilteredRecents = useMemo(() => dsFilterItems(DS_RECENT_ITEMS, dsQuery), [dsQuery]);
  const dsFilteredJumpTo = useMemo(() => dsFilterItems(DS_JUMP_TO_ITEMS, dsQuery), [dsQuery]);
  const dsHasResults = dsFilteredRecents.length > 0 || dsFilteredJumpTo.length > 0;

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Command onQueryChange={setQuery} data-testid='search'>
          <CommandTrigger asChild>
            <Button variant='outline' color='neutral'>
              <Search />
              Search
              <Kbd size='xsmall'>{MOD}K</Kbd>
            </Button>
          </CommandTrigger>
          <CommandContent>
            <CommandInput placeholder={PLACEHOLDER} />
            <CommandBody>
              <CommandGroup>
                <CommandGroupLabel>
                  <Text size='xs' color='secondary' weight='medium'>
                    {'Quick actions'}
                  </Text>
                </CommandGroupLabel>
                <CommandItem onSelect={noop}>
                  <AgentGlyph agent='wally' size={20} />
                  <Text size='sm'>{query ? `Ask Wally "${query}"` : 'Ask Wally'}</Text>
                </CommandItem>
                {!query && (
                  <>
                    <CommandItem onSelect={noop}>
                      <Users className='!icon-md' />
                      <Text size='sm'>Switch tenant</Text>
                    </CommandItem>
                    <CommandItem onSelect={noop}>
                      <Plus className='!icon-md' />
                      <Text size='sm'>Create…</Text>
                    </CommandItem>
                  </>
                )}
              </CommandGroup>

              {filteredRecents.length > 0 && (
                <CommandGroup>
                  <CommandGroupLabel>
                    <Text size='xs' color='secondary' weight='medium'>
                      {'Recent'}
                    </Text>
                  </CommandGroupLabel>
                  {filteredRecents.map(item => (
                    <CommandItem key={item.id} onSelect={noop}>
                      {item.icon}
                      <Text size='sm'>{item.label}</Text>
                      <span className='ml-auto'>
                        <Text size='xs' color='secondary'>
                          {item.date}
                        </Text>
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}

              {(hasResults || !query) && (
                <CommandGroup>
                  <CommandGroupLabel>
                    <Text size='xs' color='secondary' weight='medium'>
                      {query ? 'Go to' : 'Jump to'}
                    </Text>
                  </CommandGroupLabel>
                  {(query ? filteredJumpTo : JUMP_TO_ITEMS).map(item => (
                    <CommandItem key={item.id} onSelect={noop}>
                      {item.icon}
                      <Text size='sm'>{item.label}</Text>
                      <ChevronRight className='ml-auto !icon-sm text-text-tertiary' />
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}

              {query && !hasResults && (
                <CommandGroup>
                  <CommandEmpty>
                    <Text size='sm' color='secondary'>
                      No results
                    </Text>
                  </CommandEmpty>
                </CommandGroup>
              )}
            </CommandBody>
            <CommandFooter />
          </CommandContent>
        </Command>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.Command
          open={open}
          onOpenChange={setOpen}
          onQueryChange={setDsQuery}
          data-testid='search'
        >
          <DS.CommandTrigger asChild>
            <DS.Button variant='outline' color='neutral'>
              <Search />
              Search
              <DS.Kbd size='xsmall'>
                {typeof navigator !== 'undefined' && /Mac/i.test(navigator.userAgent)
                  ? '\u2318'
                  : 'Ctrl+'}
                K
              </DS.Kbd>
            </DS.Button>
          </DS.CommandTrigger>
          <DS.CommandContent>
            <DS.CommandInput placeholder='Search products, features, and more\u2026' />
            <DS.CommandBody>
              <DS.CommandGroup>
                <DS.CommandGroupLabel>
                  <DS.Text size='xs' color='secondary' weight='medium'>
                    Quick actions
                  </DS.Text>
                </DS.CommandGroupLabel>
                <DS.CommandItem onSelect={noop}>
                  <DS.AgentGlyph agent='wally' size={20} />
                  <DS.Text size='sm'>{dsQuery ? `Ask Wally "${dsQuery}"` : 'Ask Wally'}</DS.Text>
                </DS.CommandItem>
                {!dsQuery && (
                  <>
                    <DS.CommandItem onSelect={noop}>
                      <Users className='!icon-md' />
                      <DS.Text size='sm'>Switch tenant</DS.Text>
                    </DS.CommandItem>
                    <DS.CommandItem onSelect={noop}>
                      <Plus className='!icon-md' />
                      <DS.Text size='sm'>Create&hellip;</DS.Text>
                    </DS.CommandItem>
                  </>
                )}
              </DS.CommandGroup>
              {dsFilteredRecents.length > 0 && (
                <DS.CommandGroup>
                  <DS.CommandGroupLabel>
                    <DS.Text size='xs' color='secondary' weight='medium'>
                      Recent
                    </DS.Text>
                  </DS.CommandGroupLabel>
                  {dsFilteredRecents.map(item => (
                    <DS.CommandItem key={item.id} onSelect={noop}>
                      {item.icon}
                      <DS.Text size='sm'>{item.label}</DS.Text>
                      <span className='ml-auto'>
                        <DS.Text size='xs' color='secondary'>
                          {item.date}
                        </DS.Text>
                      </span>
                    </DS.CommandItem>
                  ))}
                </DS.CommandGroup>
              )}
              {(dsHasResults || !dsQuery) && (
                <DS.CommandGroup>
                  <DS.CommandGroupLabel>
                    <DS.Text size='xs' color='secondary' weight='medium'>
                      {dsQuery ? 'Go to' : 'Jump to'}
                    </DS.Text>
                  </DS.CommandGroupLabel>
                  {(dsQuery ? dsFilteredJumpTo : DS_JUMP_TO_ITEMS).map(item => (
                    <DS.CommandItem key={item.id} onSelect={noop}>
                      {item.icon}
                      <DS.Text size='sm'>{item.label}</DS.Text>
                      <ChevronRight className='ml-auto !icon-sm text-text-tertiary' />
                    </DS.CommandItem>
                  ))}
                </DS.CommandGroup>
              )}
              {dsQuery && !dsHasResults && (
                <DS.CommandGroup>
                  <DS.CommandEmpty>
                    <DS.Text size='sm' color='secondary'>
                      No results
                    </DS.Text>
                  </DS.CommandEmpty>
                </DS.CommandGroup>
              )}
            </DS.CommandBody>
            <DS.CommandFooter />
          </DS.CommandContent>
        </DS.Command>
      </div>
    </DS.VStack>
  );
};

/** A new user with no history: the Recent section shows "Nothing recent yet". */
export const EmptyRecents: Story = () => {
  const [query, setQuery] = useState('');
  const filteredJumpTo = filterItems(JUMP_TO_ITEMS, query);
  // DS: EmptyRecents (from components/Command/Command.stories.tsx)
  const [open, setOpen] = useState(false);
  const [dsQuery, setDsQuery] = useState('');
  const dsFilteredJumpTo = useMemo(() => dsFilterItems(DS_JUMP_TO_ITEMS, dsQuery), [dsQuery]);

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Command onQueryChange={setQuery} data-testid='search'>
          <CommandTrigger asChild>
            <Button variant='outline' color='neutral'>
              <Search />
              Search
              <Kbd size='xsmall'>{MOD}K</Kbd>
            </Button>
          </CommandTrigger>
          <CommandContent>
            <CommandInput placeholder={PLACEHOLDER} />
            <CommandBody>
              <CommandGroup>
                <CommandGroupLabel>
                  <Text size='xs' color='secondary' weight='medium'>
                    {'Quick actions'}
                  </Text>
                </CommandGroupLabel>
                <CommandItem onSelect={noop}>
                  <AgentGlyph agent='wally' size={20} />
                  <Text size='sm'>{query ? `Ask Wally "${query}"` : 'Ask Wally'}</Text>
                </CommandItem>
                {!query && (
                  <>
                    <CommandItem onSelect={noop}>
                      <Users className='!icon-md' />
                      <Text size='sm'>Switch tenant</Text>
                    </CommandItem>
                    <CommandItem onSelect={noop}>
                      <Plus className='!icon-md' />
                      <Text size='sm'>Create…</Text>
                    </CommandItem>
                  </>
                )}
              </CommandGroup>

              {!query && (
                <CommandGroup>
                  <CommandGroupLabel>
                    <Text size='xs' color='secondary' weight='medium'>
                      {'Recent'}
                    </Text>
                  </CommandGroupLabel>
                  <CommandEmpty>
                    <Text size='sm' color='secondary'>
                      Nothing recent yet
                    </Text>
                  </CommandEmpty>
                </CommandGroup>
              )}

              {filteredJumpTo.length > 0 && (
                <CommandGroup>
                  <CommandGroupLabel>
                    <Text size='xs' color='secondary' weight='medium'>
                      {query ? 'Go to' : 'Jump to'}
                    </Text>
                  </CommandGroupLabel>
                  {filteredJumpTo.map(item => (
                    <CommandItem key={item.id} onSelect={noop}>
                      {item.icon}
                      <Text size='sm'>{item.label}</Text>
                      <ChevronRight className='ml-auto !icon-sm text-text-tertiary' />
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}

              {query && filteredJumpTo.length === 0 && (
                <CommandGroup>
                  <CommandEmpty>
                    <Text size='sm' color='secondary'>
                      No results
                    </Text>
                  </CommandEmpty>
                </CommandGroup>
              )}
            </CommandBody>
            <CommandFooter />
          </CommandContent>
        </Command>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.Command open={open} onOpenChange={setOpen} onQueryChange={setDsQuery}>
          <DS.CommandTrigger asChild>
            <DS.Button variant='outline' color='neutral'>
              <Search />
              Search
              <DS.Kbd size='xsmall'>
                {typeof navigator !== 'undefined' && /Mac/i.test(navigator.userAgent)
                  ? '\u2318'
                  : 'Ctrl+'}
                K
              </DS.Kbd>
            </DS.Button>
          </DS.CommandTrigger>
          <DS.CommandContent>
            <DS.CommandInput placeholder='Search products, features, and more\u2026' />
            <DS.CommandBody>
              <DS.CommandGroup>
                <DS.CommandGroupLabel>
                  <DS.Text size='xs' color='secondary' weight='medium'>
                    Quick actions
                  </DS.Text>
                </DS.CommandGroupLabel>
                <DS.CommandItem onSelect={noop}>
                  <DS.AgentGlyph agent='wally' size={20} />
                  <DS.Text size='sm'>{dsQuery ? `Ask Wally "${dsQuery}"` : 'Ask Wally'}</DS.Text>
                </DS.CommandItem>
                {!dsQuery && (
                  <>
                    <DS.CommandItem onSelect={noop}>
                      <Users className='!icon-md' />
                      <DS.Text size='sm'>Switch tenant</DS.Text>
                    </DS.CommandItem>
                    <DS.CommandItem onSelect={noop}>
                      <Plus className='!icon-md' />
                      <DS.Text size='sm'>Create&hellip;</DS.Text>
                    </DS.CommandItem>
                  </>
                )}
              </DS.CommandGroup>
              {!dsQuery && (
                <DS.CommandGroup>
                  <DS.CommandGroupLabel>
                    <DS.Text size='xs' color='secondary' weight='medium'>
                      Recent
                    </DS.Text>
                  </DS.CommandGroupLabel>
                  <DS.CommandEmpty>
                    <DS.Text size='sm' color='secondary'>
                      Nothing recent yet
                    </DS.Text>
                  </DS.CommandEmpty>
                </DS.CommandGroup>
              )}
              {dsFilteredJumpTo.length > 0 && (
                <DS.CommandGroup>
                  <DS.CommandGroupLabel>
                    <DS.Text size='xs' color='secondary' weight='medium'>
                      {dsQuery ? 'Go to' : 'Jump to'}
                    </DS.Text>
                  </DS.CommandGroupLabel>
                  {dsFilteredJumpTo.map(item => (
                    <DS.CommandItem key={item.id} onSelect={noop}>
                      {item.icon}
                      <DS.Text size='sm'>{item.label}</DS.Text>
                      <ChevronRight className='ml-auto !icon-sm text-text-tertiary' />
                    </DS.CommandItem>
                  ))}
                </DS.CommandGroup>
              )}
              {dsQuery && dsFilteredJumpTo.length === 0 && (
                <DS.CommandGroup>
                  <DS.CommandEmpty>
                    <DS.Text size='sm' color='secondary'>
                      No results
                    </DS.Text>
                  </DS.CommandEmpty>
                </DS.CommandGroup>
              )}
            </DS.CommandBody>
            <DS.CommandFooter />
          </DS.CommandContent>
        </DS.Command>
      </div>
    </DS.VStack>
  );
};

const DS_CREATE_ITEMS: DsNavItem[] = [
  {
    id: 'create-rule',
    label: 'Rule',
    icon: <Shield className='!icon-md text-text-primary' />,
    section: 'Cloud WAF',
  },
  {
    id: 'create-trigger',
    label: 'Trigger',
    icon: <Zap className='!icon-md text-text-primary' />,
    section: 'Cloud WAF',
  },
  {
    id: 'create-app',
    label: 'Application',
    icon: <Globe className='!icon-md text-text-primary' />,
    section: 'Scanner',
  },
  {
    id: 'create-scope',
    label: 'Scan scope',
    icon: <Compass className='!icon-md text-text-primary' />,
    section: 'Scanner',
  },
  {
    id: 'create-connector',
    label: 'Connector',
    icon: <Zap className='!icon-md text-text-primary' />,
    section: 'Integrations',
  },
];

/** A sub-list page in place of the main body, with its own footer hints. */
export const SubList: Story = () => {
  const [query, setQuery] = useState('');
  const filtered = filterItems(CREATE_ITEMS, query);
  // DS: SubList (from components/Command/Command.stories.tsx)
  const [open, setOpen] = useState(false);
  const [dsQuery, setDsQuery] = useState('');
  const dsFiltered = useMemo(() => dsFilterItems(DS_CREATE_ITEMS, dsQuery), [dsQuery]);
  const grouped = useMemo(() => {
    const map = new Map<string, DsNavItem[]>();
    for (const item of dsFiltered) {
      const key = item.section ?? 'Other';
      const list = map.get(key);
      if (list) list.push(item);
      else map.set(key, [item]);
    }
    return map;
  }, [dsFiltered]);

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Command onQueryChange={setQuery} data-testid='search'>
          <CommandTrigger asChild>
            <Button variant='outline' color='neutral'>
              <Search />
              Search
              <Kbd size='xsmall'>{MOD}K</Kbd>
            </Button>
          </CommandTrigger>
          <CommandContent>
            <CommandInput placeholder='Filter creatable items…' />
            <CommandBody>
              {filtered.length > 0 ? (
                groupBySection(filtered).map(([section, items]) => (
                  <CommandGroup key={section}>
                    <CommandGroupLabel>
                      <Text size='xs' color='secondary' weight='medium'>
                        {section}
                      </Text>
                    </CommandGroupLabel>
                    {items.map(item => (
                      <CommandItem key={item.id} onSelect={noop}>
                        {item.icon}
                        <Text size='sm'>{item.label}</Text>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                ))
              ) : (
                <CommandGroup>
                  <CommandEmpty>
                    <Text size='sm' color='secondary'>
                      No results
                    </Text>
                  </CommandEmpty>
                </CommandGroup>
              )}
            </CommandBody>
            <CommandFooter>
              <span className='inline-flex items-center gap-4'>
                <Kbd size='xsmall'>esc</Kbd>
                <Text size='xs' color='secondary'>
                  back
                </Text>
              </span>
              <span className='inline-flex items-center gap-4'>
                <Kbd size='xsmall'>↵</Kbd>
                <Text size='xs' color='secondary'>
                  to select
                </Text>
              </span>
            </CommandFooter>
          </CommandContent>
        </Command>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.Command open={open} onOpenChange={setOpen} onQueryChange={setDsQuery}>
          <DS.CommandTrigger asChild>
            <DS.Button variant='outline' color='neutral'>
              <Search />
              Search
              <DS.Kbd size='xsmall'>
                {typeof navigator !== 'undefined' && /Mac/i.test(navigator.userAgent)
                  ? '\u2318'
                  : 'Ctrl+'}
                K
              </DS.Kbd>
            </DS.Button>
          </DS.CommandTrigger>
          <DS.CommandContent>
            <DS.CommandInput placeholder='Filter creatable items\u2026' />
            <DS.CommandBody>
              {dsFiltered.length > 0 ? (
                [...grouped.entries()].map(([section, items]) => (
                  <DS.CommandGroup key={section}>
                    <DS.CommandGroupLabel>
                      <DS.Text size='xs' color='secondary' weight='medium'>
                        {section}
                      </DS.Text>
                    </DS.CommandGroupLabel>
                    {items.map(item => (
                      <DS.CommandItem key={item.id} onSelect={noop}>
                        {item.icon}
                        <DS.Text size='sm'>{item.label}</DS.Text>
                      </DS.CommandItem>
                    ))}
                  </DS.CommandGroup>
                ))
              ) : (
                <DS.CommandGroup>
                  <DS.CommandEmpty>
                    <DS.Text size='sm' color='secondary'>
                      No results
                    </DS.Text>
                  </DS.CommandEmpty>
                </DS.CommandGroup>
              )}
            </DS.CommandBody>
            <DS.CommandFooter>
              <span className='inline-flex items-center gap-4'>
                <DS.Kbd size='xsmall'>esc</DS.Kbd>
                <DS.Text size='xs' color='secondary'>
                  back
                </DS.Text>
              </span>
              <span className='inline-flex items-center gap-4'>
                <DS.Kbd size='xsmall'>&crarr;</DS.Kbd>
                <DS.Text size='xs' color='secondary'>
                  to select
                </DS.Text>
              </span>
            </DS.CommandFooter>
          </DS.CommandContent>
        </DS.Command>
      </div>
    </DS.VStack>
  );
};

/** Rows rendered as links (`asChild`): Enter and a press navigate natively. */
export const ItemsAsLinks: Story = () => {
  const [query, setQuery] = useState('');
  const filtered = filterItems(JUMP_TO_ITEMS, query);
  // DS: ItemsAsLinks (from components/Command/Command.stories.tsx)
  const [open, setOpen] = useState(false);
  const [dsQuery, setDsQuery] = useState('');
  const dsFiltered = useMemo(() => dsFilterItems(DS_JUMP_TO_ITEMS, dsQuery), [dsQuery]);

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Command onQueryChange={setQuery} data-testid='search'>
          <CommandTrigger asChild>
            <Button variant='outline' color='neutral'>
              <Search />
              Search
              <Kbd size='xsmall'>{MOD}K</Kbd>
            </Button>
          </CommandTrigger>
          <CommandContent>
            <CommandInput placeholder={PLACEHOLDER} />
            <CommandBody>
              {filtered.length > 0 ? (
                <CommandGroup>
                  <CommandGroupLabel>
                    <Text size='xs' color='secondary' weight='medium'>
                      {query ? 'Go to' : 'Jump to'}
                    </Text>
                  </CommandGroupLabel>
                  {filtered.map(item => (
                    <CommandItem key={item.id} asChild onSelect={noop}>
                      <a href={`#${item.id}`}>
                        {item.icon}
                        <Text size='sm'>{item.label}</Text>
                        <ChevronRight className='ml-auto !icon-sm text-text-tertiary' />
                      </a>
                    </CommandItem>
                  ))}
                </CommandGroup>
              ) : (
                <CommandGroup>
                  <CommandEmpty>
                    <Text size='sm' color='secondary'>
                      No results
                    </Text>
                  </CommandEmpty>
                </CommandGroup>
              )}
            </CommandBody>
            <CommandFooter />
          </CommandContent>
        </Command>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.Command open={open} onOpenChange={setOpen} onQueryChange={setDsQuery}>
          <DS.CommandTrigger asChild>
            <DS.Button variant='outline' color='neutral'>
              <Search />
              Search
              <DS.Kbd size='xsmall'>
                {typeof navigator !== 'undefined' && /Mac/i.test(navigator.userAgent)
                  ? '\u2318'
                  : 'Ctrl+'}
                K
              </DS.Kbd>
            </DS.Button>
          </DS.CommandTrigger>
          <DS.CommandContent>
            <DS.CommandInput placeholder='Search products, features, and more\u2026' />
            <DS.CommandBody>
              {dsFiltered.length > 0 ? (
                <DS.CommandGroup>
                  <DS.CommandGroupLabel>
                    <DS.Text size='xs' color='secondary' weight='medium'>
                      {dsQuery ? 'Go to' : 'Jump to'}
                    </DS.Text>
                  </DS.CommandGroupLabel>
                  {dsFiltered.map(item => (
                    <DS.CommandItem key={item.id} asChild onSelect={noop}>
                      <a href={`#${item.id}`}>
                        {item.icon}
                        <DS.Text size='sm'>{item.label}</DS.Text>
                        <ChevronRight className='ml-auto !icon-sm text-text-tertiary' />
                      </a>
                    </DS.CommandItem>
                  ))}
                </DS.CommandGroup>
              ) : (
                <DS.CommandGroup>
                  <DS.CommandEmpty>
                    <DS.Text size='sm' color='secondary'>
                      No results
                    </DS.Text>
                  </DS.CommandEmpty>
                </DS.CommandGroup>
              )}
            </DS.CommandBody>
            <DS.CommandFooter />
          </DS.CommandContent>
        </DS.Command>
      </div>
    </DS.VStack>
  );
};

/** Disabled rows are skipped by the arrows and the pointer, and a press does nothing. */
export const DisabledItems: Story = () => {
  const [query, setQuery] = useState('');
  const actions = filterItems(ACTIONS, query);
  // DS: DisabledItems (from components/Command/Command.stories.tsx)
  const [open, setOpen] = useState(false);
  const [dsQuery, setDsQuery] = useState('');
  const dsActions = useMemo(
    () =>
      dsFilterItems(
        [
          { id: 'ask-wally', label: 'Ask Wally', icon: <DS.AgentGlyph agent='wally' size={20} /> },
          { id: 'switch-tenant', label: 'Switch tenant', icon: <Users className='!icon-md' /> },
          { id: 'create', label: 'Create\u2026', icon: <Plus className='!icon-md' /> },
        ],
        dsQuery,
      ),
    [dsQuery],
  );

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Command onQueryChange={setQuery} data-testid='search'>
          <CommandTrigger asChild>
            <Button variant='outline' color='neutral'>
              <Search />
              Search
              <Kbd size='xsmall'>{MOD}K</Kbd>
            </Button>
          </CommandTrigger>
          <CommandContent>
            <CommandInput placeholder={PLACEHOLDER} />
            <CommandBody>
              {actions.length > 0 ? (
                <CommandGroup>
                  <CommandGroupLabel>
                    <Text size='xs' color='secondary' weight='medium'>
                      {'Quick actions'}
                    </Text>
                  </CommandGroupLabel>
                  {actions.map(item => (
                    <CommandItem
                      key={item.id}
                      onSelect={item.id === 'switch-tenant' ? undefined : noop}
                      disabled={item.id === 'switch-tenant'}
                    >
                      {item.icon}
                      <Text size='sm'>{item.label}</Text>
                      {item.id === 'switch-tenant' && (
                        <span className='ml-auto'>
                          <Text size='xs' color='secondary'>
                            Unavailable
                          </Text>
                        </span>
                      )}
                    </CommandItem>
                  ))}
                </CommandGroup>
              ) : (
                <CommandGroup>
                  <CommandEmpty>
                    <Text size='sm' color='secondary'>
                      No results
                    </Text>
                  </CommandEmpty>
                </CommandGroup>
              )}
            </CommandBody>
            <CommandFooter />
          </CommandContent>
        </Command>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.Command open={open} onOpenChange={setOpen} onQueryChange={setDsQuery}>
          <DS.CommandTrigger asChild>
            <DS.Button variant='outline' color='neutral'>
              <Search />
              Search
              <DS.Kbd size='xsmall'>
                {typeof navigator !== 'undefined' && /Mac/i.test(navigator.userAgent)
                  ? '\u2318'
                  : 'Ctrl+'}
                K
              </DS.Kbd>
            </DS.Button>
          </DS.CommandTrigger>
          <DS.CommandContent>
            <DS.CommandInput placeholder='Search products, features, and more\u2026' />
            <DS.CommandBody>
              {dsActions.length > 0 ? (
                <DS.CommandGroup>
                  <DS.CommandGroupLabel>
                    <DS.Text size='xs' color='secondary' weight='medium'>
                      Quick actions
                    </DS.Text>
                  </DS.CommandGroupLabel>
                  {dsActions.map(item => (
                    <DS.CommandItem
                      key={item.id}
                      onSelect={item.id === 'switch-tenant' ? undefined : noop}
                      disabled={item.id === 'switch-tenant'}
                    >
                      {item.icon}
                      <DS.Text size='sm'>{item.label}</DS.Text>
                      {item.id === 'switch-tenant' && (
                        <span className='ml-auto'>
                          <DS.Text size='xs' color='secondary'>
                            Unavailable
                          </DS.Text>
                        </span>
                      )}
                    </DS.CommandItem>
                  ))}
                </DS.CommandGroup>
              ) : (
                <DS.CommandGroup>
                  <DS.CommandEmpty>
                    <DS.Text size='sm' color='secondary'>
                      No results
                    </DS.Text>
                  </DS.CommandEmpty>
                </DS.CommandGroup>
              )}
            </DS.CommandBody>
            <DS.CommandFooter />
          </DS.CommandContent>
        </DS.Command>
      </div>
    </DS.VStack>
  );
};

/** `closeOnSelect={false}` keeps it open after a pick; focus stays in the input. */
export const CloseOnSelectFalse: Story = () => {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const filtered = filterItems(JUMP_TO_ITEMS, query);

  // The picked row's id, read off the row (its `data-item-id`).
  const handleSelect = ({ event }: CommandItemSelectDetails) => {
    const row = event.target instanceof Element ? event.target.closest('[data-item-id]') : null;
    const id = row instanceof HTMLElement ? row.dataset.itemId : undefined;
    if (!id) return;
    setSelected(prev => (prev.includes(id) ? prev.filter(v => v !== id) : [...prev, id]));
  };
  // DS: CloseOnSelectFalse (from components/Command/Command.stories.tsx)
  const [open, setOpen] = useState(false);
  const [dsQuery, setDsQuery] = useState('');
  const [dsSelected, setDsSelected] = useState<string[]>([]);
  const dsFiltered = useMemo(() => dsFilterItems(DS_JUMP_TO_ITEMS, dsQuery), [dsQuery]);
  const toggleItem = useCallback(
    (id: string) =>
      setDsSelected(prev => (prev.includes(id) ? prev.filter(v => v !== id) : [...prev, id])),
    [],
  );

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Command onQueryChange={setQuery} data-testid='search'>
          <CommandTrigger asChild>
            <Button variant='outline' color='neutral'>
              <Search />
              Search
              <Kbd size='xsmall'>{MOD}K</Kbd>
            </Button>
          </CommandTrigger>
          <CommandContent>
            <CommandInput placeholder='Pick items (modal stays open)…' />
            <CommandBody>
              {filtered.length > 0 ? (
                <CommandGroup>
                  <CommandGroupLabel>
                    <Text size='xs' color='secondary' weight='medium'>
                      {`Products ${selected.length > 0 ? `(${selected.length} selected)` : ''}`}
                    </Text>
                  </CommandGroupLabel>
                  {filtered.map(item => (
                    <CommandItem
                      key={item.id}
                      data-item-id={item.id}
                      closeOnSelect={false}
                      onSelect={handleSelect}
                    >
                      {item.icon}
                      <Text size='sm'>{item.label}</Text>
                      {selected.includes(item.id) && (
                        <span className='ml-auto'>
                          <Text size='xs' color='primary-alt'>
                            Selected
                          </Text>
                        </span>
                      )}
                    </CommandItem>
                  ))}
                </CommandGroup>
              ) : (
                <CommandGroup>
                  <CommandEmpty>
                    <Text size='sm' color='secondary'>
                      No results
                    </Text>
                  </CommandEmpty>
                </CommandGroup>
              )}
            </CommandBody>
            <CommandFooter />
          </CommandContent>
        </Command>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.Command open={open} onOpenChange={setOpen} onQueryChange={setDsQuery}>
          <DS.CommandTrigger asChild>
            <DS.Button variant='outline' color='neutral'>
              <Search />
              Search
              <DS.Kbd size='xsmall'>
                {typeof navigator !== 'undefined' && /Mac/i.test(navigator.userAgent)
                  ? '\u2318'
                  : 'Ctrl+'}
                K
              </DS.Kbd>
            </DS.Button>
          </DS.CommandTrigger>
          <DS.CommandContent>
            <DS.CommandInput placeholder='Pick items (modal stays open)\u2026' />
            <DS.CommandBody>
              {dsFiltered.length > 0 ? (
                <DS.CommandGroup>
                  <DS.CommandGroupLabel>
                    <DS.Text size='xs' color='secondary' weight='medium'>
                      Products {dsSelected.length > 0 && `(${dsSelected.length} selected)`}
                    </DS.Text>
                  </DS.CommandGroupLabel>
                  {dsFiltered.map(item => (
                    <DS.CommandItem
                      key={item.id}
                      closeOnSelect={false}
                      onSelect={() => toggleItem(item.id)}
                    >
                      {item.icon}
                      <DS.Text size='sm'>{item.label}</DS.Text>
                      {dsSelected.includes(item.id) && (
                        <span className='ml-auto'>
                          <DS.Text size='xs' color='primary-alt'>
                            Selected
                          </DS.Text>
                        </span>
                      )}
                    </DS.CommandItem>
                  ))}
                </DS.CommandGroup>
              ) : (
                <DS.CommandGroup>
                  <DS.CommandEmpty>
                    <DS.Text size='sm' color='secondary'>
                      No results
                    </DS.Text>
                  </DS.CommandEmpty>
                </DS.CommandGroup>
              )}
            </DS.CommandBody>
            <DS.CommandFooter />
          </DS.CommandContent>
        </DS.Command>
      </div>
    </DS.VStack>
  );
};

/** Controlled open state with no trigger: a button opens it; focus returns to that button. */
export const Controlled: Story = () => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const filtered = filterItems(JUMP_TO_ITEMS, query);
  const handleOpen = () => setOpen(true);
  // DS: Controlled (from components/Command/Command.stories.tsx)
  const [dsOpen, setDsOpen] = useState(false);
  const [dsQuery, setDsQuery] = useState('');
  const dsFiltered = useMemo(() => dsFilterItems(DS_JUMP_TO_ITEMS, dsQuery), [dsQuery]);
  const handleDsOpen = () => setDsOpen(true);

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Button variant='outline' color='neutral' onClick={handleOpen}>
          Open Programmatically
        </Button>
        <Command open={open} onOpenChange={setOpen} onQueryChange={setQuery} data-testid='search'>
          <CommandContent>
            <CommandInput placeholder={PLACEHOLDER} />
            <CommandBody>
              {filtered.length > 0 ? (
                <CommandGroup>
                  <CommandGroupLabel>
                    <Text size='xs' color='secondary' weight='medium'>
                      {query ? 'Go to' : 'Jump to'}
                    </Text>
                  </CommandGroupLabel>
                  {filtered.map(item => (
                    <CommandItem key={item.id} onSelect={noop}>
                      {item.icon}
                      <Text size='sm'>{item.label}</Text>
                    </CommandItem>
                  ))}
                </CommandGroup>
              ) : (
                <CommandGroup>
                  <CommandEmpty>
                    <Text size='sm' color='secondary'>
                      No results
                    </Text>
                  </CommandEmpty>
                </CommandGroup>
              )}
            </CommandBody>
            <CommandFooter />
          </CommandContent>
        </Command>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.Button variant='outline' color='neutral' onClick={handleDsOpen}>
          Open Programmatically
        </DS.Button>
        <DS.Command open={dsOpen} onOpenChange={setDsOpen} onQueryChange={setDsQuery}>
          <DS.CommandContent>
            <DS.CommandInput placeholder='Search products, features, and more\u2026' />
            <DS.CommandBody>
              {dsFiltered.length > 0 ? (
                <DS.CommandGroup>
                  <DS.CommandGroupLabel>
                    <DS.Text size='xs' color='secondary' weight='medium'>
                      {dsQuery ? 'Go to' : 'Jump to'}
                    </DS.Text>
                  </DS.CommandGroupLabel>
                  {dsFiltered.map(item => (
                    <DS.CommandItem key={item.id} onSelect={noop}>
                      {item.icon}
                      <DS.Text size='sm'>{item.label}</DS.Text>
                    </DS.CommandItem>
                  ))}
                </DS.CommandGroup>
              ) : (
                <DS.CommandGroup>
                  <DS.CommandEmpty>
                    <DS.Text size='sm' color='secondary'>
                      No results
                    </DS.Text>
                  </DS.CommandEmpty>
                </DS.CommandGroup>
              )}
            </DS.CommandBody>
            <DS.CommandFooter />
          </DS.CommandContent>
        </DS.Command>
      </div>
    </DS.VStack>
  );
};

/** Many rows: the body scrolls; the input and the footer stay. */
export const Scrollable: Story = () => {
  const [query, setQuery] = useState('');
  const filtered = filterItems(FEATURES, query);
  // DS: Scrollable (from components/Command/Command.stories.tsx)
  const [open, setOpen] = useState(false);
  const [dsQuery, setDsQuery] = useState('');
  const allItems = useMemo(
    () =>
      Array.from({ length: 30 }, (_, i) => ({
        id: `item-${i}`,
        label: `Feature ${i + 1}`,
        icon: <Compass className='!icon-md text-text-primary' />,
      })),
    [],
  );
  const dsFiltered = useMemo(() => dsFilterItems(allItems, dsQuery), [allItems, dsQuery]);

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Command onQueryChange={setQuery} data-testid='search'>
          <CommandTrigger asChild>
            <Button variant='outline' color='neutral'>
              <Search />
              Search
              <Kbd size='xsmall'>{MOD}K</Kbd>
            </Button>
          </CommandTrigger>
          <CommandContent>
            <CommandInput placeholder={PLACEHOLDER} />
            <CommandBody>
              {filtered.length > 0 ? (
                <CommandGroup>
                  <CommandGroupLabel>
                    <Text size='xs' color='secondary' weight='medium'>
                      {'All features'}
                    </Text>
                  </CommandGroupLabel>
                  {filtered.map(item => (
                    <CommandItem key={item.id} onSelect={noop}>
                      {item.icon}
                      <Text size='sm'>{item.label}</Text>
                    </CommandItem>
                  ))}
                </CommandGroup>
              ) : (
                <CommandGroup>
                  <CommandEmpty>
                    <Text size='sm' color='secondary'>
                      No results
                    </Text>
                  </CommandEmpty>
                </CommandGroup>
              )}
            </CommandBody>
            <CommandFooter />
          </CommandContent>
        </Command>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.Command open={open} onOpenChange={setOpen} onQueryChange={setDsQuery}>
          <DS.CommandTrigger asChild>
            <DS.Button variant='outline' color='neutral'>
              <Search />
              Search
              <DS.Kbd size='xsmall'>
                {typeof navigator !== 'undefined' && /Mac/i.test(navigator.userAgent)
                  ? '\u2318'
                  : 'Ctrl+'}
                K
              </DS.Kbd>
            </DS.Button>
          </DS.CommandTrigger>
          <DS.CommandContent>
            <DS.CommandInput placeholder='Search products, features, and more\u2026' />
            <DS.CommandBody>
              {dsFiltered.length > 0 ? (
                <DS.CommandGroup>
                  <DS.CommandGroupLabel>
                    <DS.Text size='xs' color='secondary' weight='medium'>
                      All features
                    </DS.Text>
                  </DS.CommandGroupLabel>
                  {dsFiltered.map(item => (
                    <DS.CommandItem key={item.id} onSelect={noop}>
                      {item.icon}
                      <DS.Text size='sm'>{item.label}</DS.Text>
                    </DS.CommandItem>
                  ))}
                </DS.CommandGroup>
              ) : (
                <DS.CommandGroup>
                  <DS.CommandEmpty>
                    <DS.Text size='sm' color='secondary'>
                      No results
                    </DS.Text>
                  </DS.CommandEmpty>
                </DS.CommandGroup>
              )}
            </DS.CommandBody>
            <DS.CommandFooter />
          </DS.CommandContent>
        </DS.Command>
      </div>
    </DS.VStack>
  );
};

/**
 * Lab only: a Command opened from inside a lab Drawer. Its box stays above its backdrop
 * (SM-B12; DS's `layering.md` says never to do this), and closing the Drawer closes it.
 */
export const InDrawer: Story = () => {
  const [query, setQuery] = useState('');
  const filtered = filterItems(JUMP_TO_ITEMS, query);

  return (
    <Drawer data-testid='drawer'>
      <DrawerTrigger asChild>
        <Button variant='outline' color='neutral'>
          Open drawer
        </Button>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Drawer with a search</DrawerTitle>
        </DrawerHeader>
        <DrawerBody>
          <Command onQueryChange={setQuery} data-testid='search'>
            <CommandTrigger asChild>
              <Button variant='outline' color='neutral'>
                <Search />
                Search
                <Kbd size='xsmall'>{MOD}K</Kbd>
              </Button>
            </CommandTrigger>
            <CommandContent>
              <CommandInput placeholder={PLACEHOLDER} />
              <CommandBody>
                {filtered.length > 0 ? (
                  <CommandGroup>
                    <CommandGroupLabel>
                      <Text size='xs' color='secondary' weight='medium'>
                        {query ? 'Go to' : 'Jump to'}
                      </Text>
                    </CommandGroupLabel>
                    {filtered.map(item => (
                      <CommandItem key={item.id} onSelect={noop}>
                        {item.icon}
                        <Text size='sm'>{item.label}</Text>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                ) : (
                  <CommandGroup>
                    <CommandEmpty>
                      <Text size='sm' color='secondary'>
                        No results
                      </Text>
                    </CommandEmpty>
                  </CommandGroup>
                )}
              </CommandBody>
              <CommandFooter />
            </CommandContent>
          </Command>
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
};
