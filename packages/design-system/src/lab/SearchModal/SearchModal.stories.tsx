import { type FC, type ReactNode, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { AgentGlyph } from '../../components/AgentGlyph';
import { Button } from '../../components/Button';
import { Kbd } from '../../components/Kbd';
import * as ArkStories from '../../components/SearchModal/SearchModal.stories';
import { VStack } from '../../components/Stack';
import { Text } from '../../components/Text';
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
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '../Drawer';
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
  type SearchModalItemSelectDetails,
  SearchModalTrigger,
} from './index';

const DESCRIPTION = [
  'The lab SearchModal (behaviors `dialog` and `command` primitives) above, today’s Ark `SearchModal` story below, each closed until its trigger or Cmd/Ctrl+K opens it (the hotkey opens both halves).',
  'Look and behavior are meant to be the same: the input takes focus, the arrows move the highlight and wrap, Enter runs the highlighted row, Escape, the backdrop, the ESC button and a row press close it and return focus.',
  'What differs: the first row is shown highlighted on open (SM-B1), the pointer highlights only when it moves (SM-B2) and never scrolls (SM-B13), rows leave the Tab order (S2), the hotkey works on other layouts and with Caps Lock (SM-B5) and uncontrolled (SM-B6), the query resets through `onQueryChange` on each open (SM-B4), a disabled link does not navigate (SM-B8), the dialog is named “Search” (SM-B7), and the box stays above its backdrop inside a Drawer (InDrawer, SM-B12).',
].join(' ');

const meta = {
  title: 'Behaviors Lab/Components/SearchModal',
  component: SearchModal,
  subcomponents: {
    SearchModalTrigger,
    SearchModalContent,
    SearchModalInput,
    SearchModalBody,
    SearchModalGroup,
    SearchModalGroupLabel,
    SearchModalItem,
    SearchModalEmpty,
    SearchModalFooter,
  },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof SearchModal>;

export default meta;

type Story = StoryFn<typeof meta>;

// The Ark stories, rendered as components next to the lab version.
const Ark = ArkStories as unknown as Record<Exclude<keyof typeof ArkStories, 'default'>, FC>;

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
].map(item => ({ ...item, icon: <History className='text-text-primary !icon-md' /> }));

const JUMP_TO_ITEMS: NavItem[] = [
  { id: 'nav-scanner', label: 'Scanner', icon: <Search className='text-text-primary !icon-md' /> },
  {
    id: 'nav-api-security',
    label: 'API Security',
    icon: <Shield className='text-text-primary !icon-md' />,
  },
  {
    id: 'nav-cloud-waf',
    label: 'Cloud WAF',
    icon: <Globe className='text-text-primary !icon-md' />,
  },
  {
    id: 'nav-dashboards',
    label: 'Dashboards',
    icon: <Layers className='text-text-primary !icon-md' />,
  },
  {
    id: 'nav-settings',
    label: 'Settings',
    icon: <Settings className='text-text-primary !icon-md' />,
  },
  {
    id: 'nav-connectors',
    label: 'Connectors',
    icon: <Zap className='text-text-primary !icon-md' />,
  },
  {
    id: 'nav-audit-log',
    label: 'Audit Log',
    icon: <Clock className='text-text-primary !icon-md' />,
  },
  {
    id: 'nav-users',
    label: 'Users & Roles',
    icon: <Users className='text-text-primary !icon-md' />,
  },
];

const CREATE_ITEMS: NavItem[] = [
  {
    id: 'create-rule',
    label: 'Rule',
    icon: <Shield className='text-text-primary !icon-md' />,
    section: 'Cloud WAF',
  },
  {
    id: 'create-trigger',
    label: 'Trigger',
    icon: <Zap className='text-text-primary !icon-md' />,
    section: 'Cloud WAF',
  },
  {
    id: 'create-app',
    label: 'Application',
    icon: <Globe className='text-text-primary !icon-md' />,
    section: 'Scanner',
  },
  {
    id: 'create-scope',
    label: 'Scan scope',
    icon: <Compass className='text-text-primary !icon-md' />,
    section: 'Scanner',
  },
  {
    id: 'create-connector',
    label: 'Connector',
    icon: <Zap className='text-text-primary !icon-md' />,
    section: 'Integrations',
  },
];

const FEATURES: NavItem[] = Array.from({ length: 30 }, (_, i) => ({
  id: `item-${i}`,
  label: `Feature ${i + 1}`,
  icon: <Compass className='text-text-primary !icon-md' />,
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
const triggerButton = (
  <SearchModalTrigger asChild>
    <Button variant='outline' color='neutral'>
      <Search />
      Search
      <Kbd size='xsmall'>{MOD}K</Kbd>
    </Button>
  </SearchModalTrigger>
);

const noResults = (
  <SearchModalGroup>
    <SearchModalEmpty>
      <Text size='sm' color='secondary'>
        No results
      </Text>
    </SearchModalEmpty>
  </SearchModalGroup>
);

const groupLabel = (text: string) => (
  <SearchModalGroupLabel>
    <Text size='xs' color='secondary' weight='medium'>
      {text}
    </Text>
  </SearchModalGroupLabel>
);

/** The full palette with recent history; the reopened list starts unfiltered (SM-B4). */
export const Basic: Story = () => {
  const [query, setQuery] = useState('');
  const filteredRecents = filterItems(RECENT_ITEMS, query);
  const filteredJumpTo = filterItems(JUMP_TO_ITEMS, query);
  const hasResults = filteredRecents.length > 0 || filteredJumpTo.length > 0;

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <SearchModal onQueryChange={setQuery} data-testid='search'>
          {triggerButton}
          <SearchModalContent>
            <SearchModalInput placeholder={PLACEHOLDER} />
            <SearchModalBody>
              <SearchModalGroup>
                {groupLabel('Quick actions')}
                <SearchModalItem onSelect={noop}>
                  <AgentGlyph agent='wally' size={20} />
                  <Text size='sm'>{query ? `Ask Wally "${query}"` : 'Ask Wally'}</Text>
                </SearchModalItem>
                {!query && (
                  <>
                    <SearchModalItem onSelect={noop}>
                      <Users className='!icon-md' />
                      <Text size='sm'>Switch tenant</Text>
                    </SearchModalItem>
                    <SearchModalItem onSelect={noop}>
                      <Plus className='!icon-md' />
                      <Text size='sm'>Create…</Text>
                    </SearchModalItem>
                  </>
                )}
              </SearchModalGroup>

              {filteredRecents.length > 0 && (
                <SearchModalGroup>
                  {groupLabel('Recent')}
                  {filteredRecents.map(item => (
                    <SearchModalItem key={item.id} onSelect={noop}>
                      {item.icon}
                      <Text size='sm'>{item.label}</Text>
                      <span className='ml-auto'>
                        <Text size='xs' color='secondary'>
                          {item.date}
                        </Text>
                      </span>
                    </SearchModalItem>
                  ))}
                </SearchModalGroup>
              )}

              {(hasResults || !query) && (
                <SearchModalGroup>
                  {groupLabel(query ? 'Go to' : 'Jump to')}
                  {(query ? filteredJumpTo : JUMP_TO_ITEMS).map(item => (
                    <SearchModalItem key={item.id} onSelect={noop}>
                      {item.icon}
                      <Text size='sm'>{item.label}</Text>
                      <ChevronRight className='text-text-tertiary ml-auto !icon-sm' />
                    </SearchModalItem>
                  ))}
                </SearchModalGroup>
              )}

              {query && !hasResults && noResults}
            </SearchModalBody>
            <SearchModalFooter />
          </SearchModalContent>
        </SearchModal>
      </div>
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.Basic />
      </div>
    </VStack>
  );
};

/** A new user with no history: the Recent section shows "Nothing recent yet". */
export const EmptyRecents: Story = () => {
  const [query, setQuery] = useState('');
  const filteredJumpTo = filterItems(JUMP_TO_ITEMS, query);

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <SearchModal onQueryChange={setQuery} data-testid='search'>
          {triggerButton}
          <SearchModalContent>
            <SearchModalInput placeholder={PLACEHOLDER} />
            <SearchModalBody>
              <SearchModalGroup>
                {groupLabel('Quick actions')}
                <SearchModalItem onSelect={noop}>
                  <AgentGlyph agent='wally' size={20} />
                  <Text size='sm'>{query ? `Ask Wally "${query}"` : 'Ask Wally'}</Text>
                </SearchModalItem>
                {!query && (
                  <>
                    <SearchModalItem onSelect={noop}>
                      <Users className='!icon-md' />
                      <Text size='sm'>Switch tenant</Text>
                    </SearchModalItem>
                    <SearchModalItem onSelect={noop}>
                      <Plus className='!icon-md' />
                      <Text size='sm'>Create…</Text>
                    </SearchModalItem>
                  </>
                )}
              </SearchModalGroup>

              {!query && (
                <SearchModalGroup>
                  {groupLabel('Recent')}
                  <SearchModalEmpty>
                    <Text size='sm' color='secondary'>
                      Nothing recent yet
                    </Text>
                  </SearchModalEmpty>
                </SearchModalGroup>
              )}

              {filteredJumpTo.length > 0 && (
                <SearchModalGroup>
                  {groupLabel(query ? 'Go to' : 'Jump to')}
                  {filteredJumpTo.map(item => (
                    <SearchModalItem key={item.id} onSelect={noop}>
                      {item.icon}
                      <Text size='sm'>{item.label}</Text>
                      <ChevronRight className='text-text-tertiary ml-auto !icon-sm' />
                    </SearchModalItem>
                  ))}
                </SearchModalGroup>
              )}

              {query && filteredJumpTo.length === 0 && noResults}
            </SearchModalBody>
            <SearchModalFooter />
          </SearchModalContent>
        </SearchModal>
      </div>
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.EmptyRecents />
      </div>
    </VStack>
  );
};

/** A sub-list page in place of the main body, with its own footer hints. */
export const SubList: Story = () => {
  const [query, setQuery] = useState('');
  const filtered = filterItems(CREATE_ITEMS, query);

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <SearchModal onQueryChange={setQuery} data-testid='search'>
          {triggerButton}
          <SearchModalContent>
            <SearchModalInput placeholder='Filter creatable items…' />
            <SearchModalBody>
              {filtered.length > 0
                ? groupBySection(filtered).map(([section, items]) => (
                    <SearchModalGroup key={section}>
                      {groupLabel(section)}
                      {items.map(item => (
                        <SearchModalItem key={item.id} onSelect={noop}>
                          {item.icon}
                          <Text size='sm'>{item.label}</Text>
                        </SearchModalItem>
                      ))}
                    </SearchModalGroup>
                  ))
                : noResults}
            </SearchModalBody>
            <SearchModalFooter>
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
            </SearchModalFooter>
          </SearchModalContent>
        </SearchModal>
      </div>
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.SubList />
      </div>
    </VStack>
  );
};

/** Rows rendered as links (`asChild`): Enter and a press navigate natively. */
export const ItemsAsLinks: Story = () => {
  const [query, setQuery] = useState('');
  const filtered = filterItems(JUMP_TO_ITEMS, query);

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <SearchModal onQueryChange={setQuery} data-testid='search'>
          {triggerButton}
          <SearchModalContent>
            <SearchModalInput placeholder={PLACEHOLDER} />
            <SearchModalBody>
              {filtered.length > 0 ? (
                <SearchModalGroup>
                  {groupLabel(query ? 'Go to' : 'Jump to')}
                  {filtered.map(item => (
                    <SearchModalItem key={item.id} asChild onSelect={noop}>
                      <a href={`#${item.id}`}>
                        {item.icon}
                        <Text size='sm'>{item.label}</Text>
                        <ChevronRight className='text-text-tertiary ml-auto !icon-sm' />
                      </a>
                    </SearchModalItem>
                  ))}
                </SearchModalGroup>
              ) : (
                noResults
              )}
            </SearchModalBody>
            <SearchModalFooter />
          </SearchModalContent>
        </SearchModal>
      </div>
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.ItemsAsLinks />
      </div>
    </VStack>
  );
};

/** Disabled rows are skipped by the arrows and the pointer, and a press does nothing. */
export const DisabledItems: Story = () => {
  const [query, setQuery] = useState('');
  const actions = filterItems(ACTIONS, query);

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <SearchModal onQueryChange={setQuery} data-testid='search'>
          {triggerButton}
          <SearchModalContent>
            <SearchModalInput placeholder={PLACEHOLDER} />
            <SearchModalBody>
              {actions.length > 0 ? (
                <SearchModalGroup>
                  {groupLabel('Quick actions')}
                  {actions.map(item => (
                    <SearchModalItem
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
                    </SearchModalItem>
                  ))}
                </SearchModalGroup>
              ) : (
                noResults
              )}
            </SearchModalBody>
            <SearchModalFooter />
          </SearchModalContent>
        </SearchModal>
      </div>
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.DisabledItems />
      </div>
    </VStack>
  );
};

/** `closeOnSelect={false}` keeps it open after a pick; focus stays in the input. */
export const CloseOnSelectFalse: Story = () => {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const filtered = filterItems(JUMP_TO_ITEMS, query);

  // The picked row's id, read off the row (its `data-item-id`).
  const handleSelect = ({ event }: SearchModalItemSelectDetails) => {
    const id = (event.target as Element).closest<HTMLElement>('[data-item-id]')?.dataset.itemId;
    if (!id) return;
    setSelected(prev => (prev.includes(id) ? prev.filter(v => v !== id) : [...prev, id]));
  };

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <SearchModal onQueryChange={setQuery} data-testid='search'>
          {triggerButton}
          <SearchModalContent>
            <SearchModalInput placeholder='Pick items (modal stays open)…' />
            <SearchModalBody>
              {filtered.length > 0 ? (
                <SearchModalGroup>
                  {groupLabel(
                    `Products ${selected.length > 0 ? `(${selected.length} selected)` : ''}`,
                  )}
                  {filtered.map(item => (
                    <SearchModalItem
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
                    </SearchModalItem>
                  ))}
                </SearchModalGroup>
              ) : (
                noResults
              )}
            </SearchModalBody>
            <SearchModalFooter />
          </SearchModalContent>
        </SearchModal>
      </div>
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.CloseOnSelectFalse />
      </div>
    </VStack>
  );
};

/** Controlled open state with no trigger: a button opens it; focus returns to that button. */
export const Controlled: Story = () => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const filtered = filterItems(JUMP_TO_ITEMS, query);
  const handleOpen = () => setOpen(true);

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Button variant='outline' color='neutral' onClick={handleOpen}>
          Open Programmatically
        </Button>
        <SearchModal
          open={open}
          onOpenChange={setOpen}
          onQueryChange={setQuery}
          data-testid='search'
        >
          <SearchModalContent>
            <SearchModalInput placeholder={PLACEHOLDER} />
            <SearchModalBody>
              {filtered.length > 0 ? (
                <SearchModalGroup>
                  {groupLabel(query ? 'Go to' : 'Jump to')}
                  {filtered.map(item => (
                    <SearchModalItem key={item.id} onSelect={noop}>
                      {item.icon}
                      <Text size='sm'>{item.label}</Text>
                    </SearchModalItem>
                  ))}
                </SearchModalGroup>
              ) : (
                noResults
              )}
            </SearchModalBody>
            <SearchModalFooter />
          </SearchModalContent>
        </SearchModal>
      </div>
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.Controlled />
      </div>
    </VStack>
  );
};

/** Many rows: the body scrolls; the input and the footer stay. */
export const Scrollable: Story = () => {
  const [query, setQuery] = useState('');
  const filtered = filterItems(FEATURES, query);

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <SearchModal onQueryChange={setQuery} data-testid='search'>
          {triggerButton}
          <SearchModalContent>
            <SearchModalInput placeholder={PLACEHOLDER} />
            <SearchModalBody>
              {filtered.length > 0 ? (
                <SearchModalGroup>
                  {groupLabel('All features')}
                  {filtered.map(item => (
                    <SearchModalItem key={item.id} onSelect={noop}>
                      {item.icon}
                      <Text size='sm'>{item.label}</Text>
                    </SearchModalItem>
                  ))}
                </SearchModalGroup>
              ) : (
                noResults
              )}
            </SearchModalBody>
            <SearchModalFooter />
          </SearchModalContent>
        </SearchModal>
      </div>
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.Scrollable />
      </div>
    </VStack>
  );
};

/**
 * Lab only: a SearchModal opened from inside a lab Drawer. Its box stays above its backdrop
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
          <SearchModal onQueryChange={setQuery} data-testid='search'>
            {triggerButton}
            <SearchModalContent>
              <SearchModalInput placeholder={PLACEHOLDER} />
              <SearchModalBody>
                {filtered.length > 0 ? (
                  <SearchModalGroup>
                    {groupLabel(query ? 'Go to' : 'Jump to')}
                    {filtered.map(item => (
                      <SearchModalItem key={item.id} onSelect={noop}>
                        {item.icon}
                        <Text size='sm'>{item.label}</Text>
                      </SearchModalItem>
                    ))}
                  </SearchModalGroup>
                ) : (
                  noResults
                )}
              </SearchModalBody>
              <SearchModalFooter />
            </SearchModalContent>
          </SearchModal>
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
};
