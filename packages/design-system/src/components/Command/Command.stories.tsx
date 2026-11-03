import { useCallback, useMemo, useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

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
} from '../../icons';
import { AgentGlyph } from '../AgentGlyph';
import { Button } from '../Button';
import { Kbd } from '../Kbd';
import { Text } from '../Text';
import { Command, type CommandProps } from './Command';
import { CommandBody } from './CommandBody';
import { CommandContent } from './CommandContent';
import { CommandEmpty } from './CommandEmpty';
import { CommandFooter } from './CommandFooter';
import { CommandGroup } from './CommandGroup';
import { CommandGroupLabel } from './CommandGroupLabel';
import { CommandInput } from './CommandInput';
import { CommandItem } from './CommandItem';
import { CommandTrigger } from './CommandTrigger';

const DESCRIPTION =
  'A command-palette dialog opened with Cmd+K (Ctrl+K on Windows/Linux). ' +
  'Provides a search input, grouped item lists, keyboard navigation, and a footer with keyboard hints. ' +
  'Content is consumer-assembled: the component is a composable shell, not a hard-wired feature.';

const meta = {
  title: 'Navigation/Command',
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
    docs: {
      description: {
        component: DESCRIPTION,
      },
    },
  },
} satisfies Meta<typeof Command>;

export default meta;

// ---------------------------------------------------------------------------
// Shared mock data
// ---------------------------------------------------------------------------

const noop = () => undefined;

interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  section?: string;
}

const RECENT_ITEMS: (NavItem & { date: string })[] = [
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

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function filterItems<T extends NavItem>(items: T[], query: string): T[] {
  if (!query) return items;
  const q = query.toLowerCase();
  return items.filter(item => item.label.toLowerCase().includes(q));
}

// ---------------------------------------------------------------------------
// Stories
// ---------------------------------------------------------------------------

/**
 * The full palette with recent history. Type to filter: "Jump to" relabels to
 * "Go to", recents hide when nothing matches, and a no-results fallback offers
 * Ask Wally. Covers PRD states 1, 3, 4 and 5.
 */
export const Basic: StoryFn<CommandProps> = () => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const filteredRecents = useMemo(() => filterItems(RECENT_ITEMS, query), [query]);
  const filteredJumpTo = useMemo(() => filterItems(JUMP_TO_ITEMS, query), [query]);
  const hasResults = filteredRecents.length > 0 || filteredJumpTo.length > 0;

  return (
    <Command open={open} onOpenChange={setOpen} onQueryChange={setQuery} data-testid='search'>
      <CommandTrigger asChild>
        <Button variant='outline' color='neutral'>
          <Search />
          Search
          <Kbd size='xsmall'>
            {typeof navigator !== 'undefined' && /Mac/i.test(navigator.userAgent)
              ? '\u2318'
              : 'Ctrl+'}
            K
          </Kbd>
        </Button>
      </CommandTrigger>
      <CommandContent>
        <CommandInput placeholder='Search products, features, and more\u2026' />
        <CommandBody>
          <CommandGroup>
            <CommandGroupLabel>
              <Text size='xs' color='secondary' weight='medium'>
                Quick actions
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
                  <Text size='sm'>Create&hellip;</Text>
                </CommandItem>
              </>
            )}
          </CommandGroup>

          {filteredRecents.length > 0 && (
            <CommandGroup>
              <CommandGroupLabel>
                <Text size='xs' color='secondary' weight='medium'>
                  Recent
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
  );
};

/**
 * A new user with no history. The Recent section shows "Nothing recent yet"
 * instead of items. Matches PRD state 2.
 */
export const EmptyRecents: StoryFn<CommandProps> = () => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const filteredJumpTo = useMemo(() => filterItems(JUMP_TO_ITEMS, query), [query]);

  return (
    <Command open={open} onOpenChange={setOpen} onQueryChange={setQuery}>
      <CommandTrigger asChild>
        <Button variant='outline' color='neutral'>
          <Search />
          Search
          <Kbd size='xsmall'>
            {typeof navigator !== 'undefined' && /Mac/i.test(navigator.userAgent)
              ? '\u2318'
              : 'Ctrl+'}
            K
          </Kbd>
        </Button>
      </CommandTrigger>
      <CommandContent>
        <CommandInput placeholder='Search products, features, and more\u2026' />
        <CommandBody>
          <CommandGroup>
            <CommandGroupLabel>
              <Text size='xs' color='secondary' weight='medium'>
                Quick actions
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
                  <Text size='sm'>Create&hellip;</Text>
                </CommandItem>
              </>
            )}
          </CommandGroup>

          {!query && (
            <CommandGroup>
              <CommandGroupLabel>
                <Text size='xs' color='secondary' weight='medium'>
                  Recent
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
  );
};

/**
 * A sub-list page pushed in place of the main body. Used for "Create\u2026" and
 * "Switch tenant". The footer changes to show "esc back" and "enter to select".
 * Demonstrates PRD states 6 and 7.
 */
export const SubList: StoryFn<CommandProps> = () => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => filterItems(CREATE_ITEMS, query), [query]);
  const grouped = useMemo(() => {
    const map = new Map<string, NavItem[]>();
    for (const item of filtered) {
      const key = item.section ?? 'Other';
      const list = map.get(key);
      if (list) list.push(item);
      else map.set(key, [item]);
    }
    return map;
  }, [filtered]);

  return (
    <Command open={open} onOpenChange={setOpen} onQueryChange={setQuery}>
      <CommandTrigger asChild>
        <Button variant='outline' color='neutral'>
          <Search />
          Search
          <Kbd size='xsmall'>
            {typeof navigator !== 'undefined' && /Mac/i.test(navigator.userAgent)
              ? '\u2318'
              : 'Ctrl+'}
            K
          </Kbd>
        </Button>
      </CommandTrigger>
      <CommandContent>
        <CommandInput placeholder='Filter creatable items\u2026' />
        <CommandBody>
          {filtered.length > 0 ? (
            [...grouped.entries()].map(([section, items]) => (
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
            <Kbd size='xsmall'>&crarr;</Kbd>
            <Text size='xs' color='secondary'>
              to select
            </Text>
          </span>
        </CommandFooter>
      </CommandContent>
    </Command>
  );
};

/**
 * Items rendered as links via `asChild`, for cases where results navigate to a URL.
 */
export const ItemsAsLinks: StoryFn<CommandProps> = () => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => filterItems(JUMP_TO_ITEMS, query), [query]);

  return (
    <Command open={open} onOpenChange={setOpen} onQueryChange={setQuery}>
      <CommandTrigger asChild>
        <Button variant='outline' color='neutral'>
          <Search />
          Search
          <Kbd size='xsmall'>
            {typeof navigator !== 'undefined' && /Mac/i.test(navigator.userAgent)
              ? '\u2318'
              : 'Ctrl+'}
            K
          </Kbd>
        </Button>
      </CommandTrigger>
      <CommandContent>
        <CommandInput placeholder='Search products, features, and more\u2026' />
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
  );
};

/**
 * Disabled items are excluded from keyboard navigation and cannot be selected.
 */
export const DisabledItems: StoryFn<CommandProps> = () => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const actions = useMemo(
    () =>
      filterItems(
        [
          { id: 'ask-wally', label: 'Ask Wally', icon: <AgentGlyph agent='wally' size={20} /> },
          { id: 'switch-tenant', label: 'Switch tenant', icon: <Users className='!icon-md' /> },
          { id: 'create', label: 'Create\u2026', icon: <Plus className='!icon-md' /> },
        ],
        query,
      ),
    [query],
  );

  return (
    <Command open={open} onOpenChange={setOpen} onQueryChange={setQuery}>
      <CommandTrigger asChild>
        <Button variant='outline' color='neutral'>
          <Search />
          Search
          <Kbd size='xsmall'>
            {typeof navigator !== 'undefined' && /Mac/i.test(navigator.userAgent)
              ? '\u2318'
              : 'Ctrl+'}
            K
          </Kbd>
        </Button>
      </CommandTrigger>
      <CommandContent>
        <CommandInput placeholder='Search products, features, and more\u2026' />
        <CommandBody>
          {actions.length > 0 ? (
            <CommandGroup>
              <CommandGroupLabel>
                <Text size='xs' color='secondary' weight='medium'>
                  Quick actions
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
  );
};

/**
 * `closeOnSelect={false}` keeps the modal open after selecting an item, useful
 * for multi-step flows like the sub-list mechanic.
 */
export const CloseOnSelectFalse: StoryFn<CommandProps> = () => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>([]);

  const filtered = useMemo(() => filterItems(JUMP_TO_ITEMS, query), [query]);

  const toggleItem = useCallback(
    (id: string) =>
      setSelected(prev => (prev.includes(id) ? prev.filter(v => v !== id) : [...prev, id])),
    [],
  );

  return (
    <Command open={open} onOpenChange={setOpen} onQueryChange={setQuery}>
      <CommandTrigger asChild>
        <Button variant='outline' color='neutral'>
          <Search />
          Search
          <Kbd size='xsmall'>
            {typeof navigator !== 'undefined' && /Mac/i.test(navigator.userAgent)
              ? '\u2318'
              : 'Ctrl+'}
            K
          </Kbd>
        </Button>
      </CommandTrigger>
      <CommandContent>
        <CommandInput placeholder='Pick items (modal stays open)\u2026' />
        <CommandBody>
          {filtered.length > 0 ? (
            <CommandGroup>
              <CommandGroupLabel>
                <Text size='xs' color='secondary' weight='medium'>
                  Products {selected.length > 0 && `(${selected.length} selected)`}
                </Text>
              </CommandGroupLabel>
              {filtered.map(item => (
                <CommandItem
                  key={item.id}
                  closeOnSelect={false}
                  onSelect={() => toggleItem(item.id)}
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
  );
};

/**
 * Controlled open state, driven entirely from outside the component.
 * No `CommandTrigger` — the button calls `setOpen` directly.
 */
export const Controlled: StoryFn<CommandProps> = () => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => filterItems(JUMP_TO_ITEMS, query), [query]);

  return (
    <>
      <Button variant='outline' color='neutral' onClick={() => setOpen(true)}>
        Open Programmatically
      </Button>
      <Command open={open} onOpenChange={setOpen} onQueryChange={setQuery}>
        <CommandContent>
          <CommandInput placeholder='Search products, features, and more\u2026' />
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
    </>
  );
};

/**
 * The scrollable body when there are many items. The input and footer stay fixed
 * while the body scrolls.
 */
export const Scrollable: StoryFn<CommandProps> = () => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const allItems = useMemo(
    () =>
      Array.from({ length: 30 }, (_, i) => ({
        id: `item-${i}`,
        label: `Feature ${i + 1}`,
        icon: <Compass className='!icon-md text-text-primary' />,
      })),
    [],
  );

  const filtered = useMemo(() => filterItems(allItems, query), [allItems, query]);

  return (
    <Command open={open} onOpenChange={setOpen} onQueryChange={setQuery}>
      <CommandTrigger asChild>
        <Button variant='outline' color='neutral'>
          <Search />
          Search
          <Kbd size='xsmall'>
            {typeof navigator !== 'undefined' && /Mac/i.test(navigator.userAgent)
              ? '\u2318'
              : 'Ctrl+'}
            K
          </Kbd>
        </Button>
      </CommandTrigger>
      <CommandContent>
        <CommandInput placeholder='Search products, features, and more\u2026' />
        <CommandBody>
          {filtered.length > 0 ? (
            <CommandGroup>
              <CommandGroupLabel>
                <Text size='xs' color='secondary' weight='medium'>
                  All features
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
  );
};
