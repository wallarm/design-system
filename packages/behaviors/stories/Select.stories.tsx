import { type ChangeEvent, useState } from 'react';

import type { ListStatus, PathNode, PositionOptions } from '@wallarm-org/behaviors';
import {
  Portal,
  SelectApplyTrigger,
  SelectCancelTrigger,
  SelectClearTrigger,
  SelectContent,
  SelectContentForm,
  SelectContentLevel,
  SelectControl,
  SelectEmpty,
  SelectHiddenSelect,
  SelectItem,
  SelectItemGroup,
  SelectItemGroupLabel,
  SelectItemIcon,
  SelectItemIndicator,
  SelectItemText,
  SelectLevel,
  SelectLevels,
  SelectList,
  SelectPositioner,
  SelectRetryTrigger,
  SelectRoot,
  SelectSelectAll,
  SelectSeparator,
  SelectStatus,
  SelectTrigger,
  SelectValueIcon,
  SelectValueText,
} from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Check, ChevronDown, ChevronRight, Globe, Minus, Server, X } from './icons';

const meta = {
  title: 'Behaviors/Primitives/Select',
  component: SelectRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof SelectRoot>;

export default meta;

// Under the trigger's start edge, 4px away.
const positioning: PositionOptions = { placement: 'bottom-start', gutter: 4 };

const FRAMEWORKS: PathNode[] = [
  { value: 'react', label: 'React' },
  { value: 'vue', label: 'Vue' },
  { value: 'angular', label: 'Angular', disabled: true },
  { value: 'svelte', label: 'Svelte' },
];
const frameworks = () => FRAMEWORKS;

/** Click Framework and choose Vue: the list closes and the trigger shows Vue. With the list closed, press Right Arrow on the trigger: the value moves to Svelte, skipping the disabled Angular. */
export const Basic: StoryFn<typeof meta> = () => (
  <SelectRoot items={frameworks} name='framework' positioning={positioning} data-testid='select'>
    <SelectTrigger aria-label='Framework'>
      <SelectValueText placeholder='Choose...' />
      <ChevronDown />
    </SelectTrigger>
    <SelectHiddenSelect />
    <Portal>
      <SelectPositioner>
        <SelectContent>
          {FRAMEWORKS.map(node => (
            <SelectItem key={node.value} value={node.value} disabled={node.disabled}>
              <SelectItemText>{node.label}</SelectItemText>
              <SelectItemIndicator>
                <Check />
              </SelectItemIndicator>
            </SelectItem>
          ))}
        </SelectContent>
      </SelectPositioner>
    </Portal>
  </SelectRoot>
);

/** Open Frameworks and check React and Vue: the checks change, but the trigger still says Choose... Click Apply to commit both. Cancel, Escape or a click outside drops the picks. The options sit in a `SelectList`, the listbox, so the footer's buttons stay outside it: Tab goes from the list to Cancel and Apply. */
export const Apply: StoryFn<typeof meta> = () => (
  <SelectRoot items={frameworks} multiple positioning={positioning} data-testid='select-apply'>
    <SelectTrigger aria-label='Frameworks'>
      <SelectValueText placeholder='Choose...' />
      <ChevronDown />
    </SelectTrigger>
    <Portal>
      <SelectPositioner>
        <SelectContent>
          <SelectList>
            {FRAMEWORKS.map(node => (
              <SelectItem key={node.value} value={node.value} disabled={node.disabled}>
                <SelectItemText>{node.label}</SelectItemText>
                <SelectItemIndicator>
                  <Check />
                </SelectItemIndicator>
              </SelectItem>
            ))}
          </SelectList>
          <div>
            <SelectCancelTrigger>Cancel</SelectCancelTrigger>
            <SelectApplyTrigger>Apply</SelectApplyTrigger>
          </div>
        </SelectContent>
      </SelectPositioner>
    </Portal>
  </SelectRoot>
);

const REGIONS: PathNode[] = [
  {
    value: 'eu',
    label: 'Europe',
    children: [
      { value: 'fra', label: 'Frankfurt' },
      { value: 'ams', label: 'Amsterdam' },
    ],
  },
  {
    value: 'us',
    label: 'United States',
    children: [
      { value: 'iad', label: 'North Virginia' },
      { value: 'sfo', label: 'San Francisco' },
    ],
  },
  { value: 'sg', label: 'Singapore' },
];
const regions = () => REGIONS;

/** The branch a value sits in (or the value, when it is a branch): the level to show beside. */
const openBranch = (value: string | null) =>
  REGIONS.find(node => node.value === value || node.children?.some(child => child.value === value));

/**
 * Open Region with Down Arrow: Europe is highlighted and its level opens beside it. Press Right
 * Arrow to enter it, then Down Arrow and Enter: the trigger shows Amsterdam. Hover United States to
 * open its level instead.
 */
export const Nested: StoryFn<typeof meta> = () => {
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const branch = openBranch(highlighted);

  const handleHighlightChange = (value: string | null) => setHighlighted(value);

  return (
    <SelectRoot
      items={regions}
      onHighlightChange={handleHighlightChange}
      positioning={positioning}
      data-testid='region'
    >
      <SelectTrigger aria-label='Region'>
        <SelectValueText placeholder='Region' />
        <ChevronDown />
      </SelectTrigger>
      <Portal>
        <SelectPositioner>
          <SelectContent>
            <SelectLevel parent={null}>
              {REGIONS.map(node => (
                <SelectItem key={node.value} value={node.value}>
                  <SelectItemText>{node.label}</SelectItemText>
                  {node.children ? (
                    <ChevronRight />
                  ) : (
                    <SelectItemIndicator>
                      <Check />
                    </SelectItemIndicator>
                  )}
                </SelectItem>
              ))}
            </SelectLevel>
            {branch?.children && (
              <SelectLevel parent={branch.value}>
                {branch.children.map(node => (
                  <SelectItem key={node.value} value={node.value}>
                    <SelectItemText>{node.label}</SelectItemText>
                    <SelectItemIndicator>
                      <Check />
                    </SelectItemIndicator>
                  </SelectItem>
                ))}
              </SelectLevel>
            )}
          </SelectContent>
        </SelectPositioner>
      </Portal>
    </SelectRoot>
  );
};

/**
 * The levels in panels of their own, as a filter cascade: the top panel holds the `SelectList`
 * with the top level above a footer, and each deeper level sits beside it, outside the List. The
 * List takes them into its tree with `aria-owns`, so a screen reader hears one tree. Open Region,
 * press Right Arrow on Europe and Enter on Amsterdam: the pick waits for Apply. Tab moves from the
 * list to Cancel and Apply.
 */
export const LevelPanels: StoryFn<typeof meta> = () => (
  <SelectRoot items={regions} positioning={positioning} data-testid='region-panels'>
    <SelectTrigger aria-label='Region'>
      <SelectValueText placeholder='Region' />
      <ChevronDown />
    </SelectTrigger>
    <Portal>
      <SelectPositioner>
        <SelectContent>
          <SelectLevels>
            {level => {
              const own = (
                <SelectLevel parent={level.parent}>
                  {level.items.map(node => (
                    <SelectItem key={node.value} value={node.value}>
                      <SelectItemText>{node.label}</SelectItemText>
                      {node.children ? (
                        <ChevronRight />
                      ) : (
                        <SelectItemIndicator>
                          <Check />
                        </SelectItemIndicator>
                      )}
                    </SelectItem>
                  ))}
                </SelectLevel>
              );
              return level.parent === null ? (
                <div>
                  <SelectList>{own}</SelectList>
                  <div>
                    <SelectCancelTrigger>Cancel</SelectCancelTrigger>
                    <SelectApplyTrigger>Apply</SelectApplyTrigger>
                  </div>
                </div>
              ) : (
                own
              );
            }}
          </SelectLevels>
        </SelectContent>
      </SelectPositioner>
    </Portal>
  </SelectRoot>
);

// A filter list's rows: «All» clears the value (`clears`), and a "Selected" row stands for its
// item (`alias`): neither is ever a value, so the form never sees them.
const SERVICES: PathNode[] = [
  { value: 'all', label: 'All services', clears: true },
  { value: 'selected:api', label: 'API gateway', alias: 'api' },
  { value: 'api', label: 'API gateway' },
  { value: 'auth', label: 'Auth' },
  { value: 'billing', label: 'Billing' },
];
const services = () => SERVICES;
const SERVICE_ICONS: Record<string, typeof Globe> = { api: Globe, auth: Server, billing: Server };

/** Open Frameworks: Select all is mixed, since React is picked. Click it: every enabled framework is picked (not the disabled Angular) and it reads checked; click again to unpick them all. */
export const SelectAll: StoryFn<typeof meta> = () => (
  <SelectRoot
    items={frameworks}
    multiple
    defaultValue={[['react']]}
    positioning={positioning}
    data-testid='select-all'
  >
    <SelectTrigger aria-label='Frameworks'>
      <SelectValueText placeholder='Choose...' />
      <ChevronDown />
    </SelectTrigger>
    <Portal>
      <SelectPositioner>
        <SelectContent>
          <SelectSelectAll>
            Select all
            <Check />
            <Minus />
          </SelectSelectAll>
          <SelectSeparator />
          {FRAMEWORKS.map(node => (
            <SelectItem key={node.value} value={node.value} disabled={node.disabled}>
              <SelectItemText>{node.label}</SelectItemText>
              <SelectItemIndicator>
                <Check />
              </SelectItemIndicator>
            </SelectItem>
          ))}
        </SelectContent>
      </SelectPositioner>
    </Portal>
  </SelectRoot>
);

/** Open Service: «All services» is checked while nothing is picked. Pick Billing, open again and pick «All services»: the value is empty again. Pick the "Selected" API gateway row: the one below it reads picked too, and the trigger shows its globe icon. */
export const FilterRows: StoryFn<typeof meta> = () => (
  <SelectRoot items={services} name='service' positioning={positioning} data-testid='select-filter'>
    <SelectTrigger aria-label='Service'>
      <SelectValueIcon />
      <SelectValueText placeholder='All services' />
      <ChevronDown />
    </SelectTrigger>
    <SelectHiddenSelect />
    <Portal>
      <SelectPositioner>
        <SelectContent>
          {SERVICES.map(node => {
            const Icon = SERVICE_ICONS[node.alias ?? node.value];
            return (
              <SelectItem key={node.value} value={node.value}>
                {Icon && (
                  <SelectItemIcon>
                    <Icon />
                  </SelectItemIcon>
                )}
                <SelectItemText>{node.label}</SelectItemText>
                <SelectItemIndicator>
                  <Check />
                </SelectItemIndicator>
              </SelectItem>
            );
          })}
          <SelectEmpty>Nothing matches</SelectEmpty>
        </SelectContent>
      </SelectPositioner>
    </Portal>
  </SelectRoot>
);

const LANGUAGES: PathNode[] = [
  { value: 'ts', label: 'TypeScript' },
  { value: 'js', label: 'JavaScript' },
  { value: 'go', label: 'Go' },
  { value: 'rust', label: 'Rust' },
  { value: 'python', label: 'Python' },
];
const languages = () => LANGUAGES;
const GROUPS = [
  { label: 'Web', values: ['ts', 'js'] },
  { label: 'Systems', values: ['go', 'rust'] },
  { label: 'Scripting', values: ['python'] },
];
const languageLabel = (value: string) => LANGUAGES.find(node => node.value === value)?.label;

/** Open Language: the items sit in three groups, each a `group` named by its label. Down Arrow walks across the groups as one list. */
export const Groups: StoryFn<typeof meta> = () => (
  <SelectRoot items={languages} positioning={positioning} data-testid='select-groups'>
    <SelectTrigger aria-label='Language'>
      <SelectValueText placeholder='Choose...' />
      <ChevronDown />
    </SelectTrigger>
    <Portal>
      <SelectPositioner>
        <SelectContent>
          {GROUPS.map(group => (
            <SelectItemGroup key={group.label}>
              <SelectItemGroupLabel>{group.label}</SelectItemGroupLabel>
              {group.values.map(value => (
                <SelectItem key={value} value={value}>
                  <SelectItemText>{languageLabel(value)}</SelectItemText>
                  <SelectItemIndicator>
                    <Check />
                  </SelectItemIndicator>
                </SelectItem>
              ))}
            </SelectItemGroup>
          ))}
        </SelectContent>
      </SelectPositioner>
    </Portal>
  </SelectRoot>
);

/** React and Vue are picked, so the × beside the trigger shows. Click it: the value clears, the × hides and focus moves to the trigger. */
export const Clearable: StoryFn<typeof meta> = () => (
  <SelectRoot
    items={frameworks}
    multiple
    defaultValue={[['react'], ['vue']]}
    positioning={positioning}
    data-testid='select-clear'
  >
    <SelectControl>
      <SelectTrigger aria-label='Frameworks'>
        <SelectValueText placeholder='Choose...' />
        <ChevronDown />
      </SelectTrigger>
      <SelectClearTrigger>
        <X />
      </SelectClearTrigger>
    </SelectControl>
    <Portal>
      <SelectPositioner>
        <SelectContent>
          {FRAMEWORKS.map(node => (
            <SelectItem key={node.value} value={node.value} disabled={node.disabled}>
              <SelectItemText>{node.label}</SelectItemText>
              <SelectItemIndicator>
                <Check />
              </SelectItemIndicator>
            </SelectItem>
          ))}
        </SelectContent>
      </SelectPositioner>
    </Portal>
  </SelectRoot>
);

// The top level is known; each region loads its sites. The US fails on its first load.
const LAZY_REGIONS: PathNode[] = [
  { value: 'eu', label: 'Europe', lazy: true },
  { value: 'us', label: 'United States', lazy: true },
  { value: 'sg', label: 'Singapore' },
];
const lazyRegions = () => LAZY_REGIONS;
const SITES: Record<string, PathNode[]> = {
  eu: [
    { value: 'fra', label: 'Frankfurt' },
    { value: 'ams', label: 'Amsterdam' },
  ],
  us: [
    { value: 'iad', label: 'North Virginia' },
    { value: 'sfo', label: 'San Francisco' },
  ],
};
let usFailed = false;
const loadSites = (value: string) =>
  new Promise<PathNode[]>((resolve, reject) => {
    setTimeout(() => {
      if (value === 'us' && !usFailed) {
        usFailed = true;
        reject(new Error('timeout'));
      } else resolve(SITES[value] ?? []);
    }, 800);
  });

/** Open Site and hover Europe: its level shows Loading… for a moment, then its sites. Hover United States: its first load fails, so its level says so and a Retry shows beside it; Tab to it or press it to load the sites. A level loads once. The levels sit in a `SelectList`, the tree, and the Retry outside it. */
export const LazyLevels: StoryFn<typeof meta> = () => (
  <SelectRoot
    items={lazyRegions}
    loadChildren={loadSites}
    positioning={positioning}
    data-testid='select-lazy'
  >
    <SelectTrigger aria-label='Site'>
      <SelectValueText placeholder='Site' />
      <ChevronDown />
    </SelectTrigger>
    <Portal>
      <SelectPositioner>
        <SelectContent>
          <SelectList>
            <SelectLevels>
              {level => (
                <SelectLevel parent={level.parent}>
                  {level.status === 'loading' && <p>Loading…</p>}
                  {level.status === 'error' && <p>Couldn’t load.</p>}
                  {level.items.map(node => (
                    <SelectItem key={node.value} value={node.value}>
                      <SelectItemText>{node.label}</SelectItemText>
                      {node.lazy || node.children ? (
                        <ChevronRight />
                      ) : (
                        <SelectItemIndicator>
                          <Check />
                        </SelectItemIndicator>
                      )}
                    </SelectItem>
                  ))}
                </SelectLevel>
              )}
            </SelectLevels>
          </SelectList>
          {/* A failed level's Retry: a button, so outside the tree, which may hold only its items. */}
          <SelectLevels>
            {level =>
              level.status === 'error' && (
                <SelectRetryTrigger parent={level.parent ?? ''}>Retry</SelectRetryTrigger>
              )
            }
          </SelectLevels>
        </SelectContent>
      </SelectPositioner>
    </Portal>
  </SelectRoot>
);

const PERIODS: PathNode[] = [
  { value: 'day', label: 'Last 24 hours' },
  { value: 'week', label: 'Last 7 days' },
  { value: 'custom', label: 'Custom range', content: true },
];
const periods = () => PERIODS;
/** The custom value Set range commits: the two dates. */
const toRange = (data: FormData) => ({ from: data.get('from'), to: data.get('to') });

/** Open Period and press End, then Right Arrow: Custom range opens a dialog level with focus in From. Fill both dates and press Set range: the select closes with Custom range picked and the range as its custom value. Escape goes back to the list. The levels sit in a `SelectList`, the tree, and the dialog beside it. */
export const CustomRange: StoryFn<typeof meta> = () => {
  const [range, setRange] = useState<unknown>();

  const handleValueChange = (_value: string[][], details: { custom?: unknown }) =>
    setRange(details.custom);

  return (
    <SelectRoot
      items={periods}
      onValueChange={handleValueChange}
      positioning={positioning}
      data-testid='select-period'
    >
      <SelectTrigger aria-label='Period'>
        <SelectValueText placeholder='Period' />
        <ChevronDown />
      </SelectTrigger>
      <output data-testid='select-period-range'>
        {range ? JSON.stringify(range) : 'No range'}
      </output>
      <Portal>
        <SelectPositioner>
          <SelectContent>
            <SelectList>
              <SelectLevels>
                {level =>
                  level.kind === 'items' && (
                    <SelectLevel parent={level.parent}>
                      {level.items.map(node => (
                        <SelectItem key={node.value} value={node.value}>
                          <SelectItemText>{node.label}</SelectItemText>
                          {node.content ? (
                            <ChevronRight />
                          ) : (
                            <SelectItemIndicator>
                              <Check />
                            </SelectItemIndicator>
                          )}
                        </SelectItem>
                      ))}
                    </SelectLevel>
                  )
                }
              </SelectLevels>
            </SelectList>
            {/* The custom range's fields: the content level of the highlighted Custom range row. */}
            <SelectLevels>
              {level =>
                level.kind === 'content' && (
                  <SelectContentLevel parent={level.parent ?? ''}>
                    <SelectContentForm toValue={toRange}>
                      <label>
                        From
                        <input name='from' type='date' required />
                      </label>
                      <label>
                        To
                        <input name='to' type='date' required />
                      </label>
                      <button type='submit'>Set range</button>
                    </SelectContentForm>
                  </SelectContentLevel>
                )
              }
            </SelectLevels>
          </SelectContent>
        </SelectPositioner>
      </Portal>
    </SelectRoot>
  );
};

const COUNTRIES: PathNode[] = [
  'Argentina',
  'Australia',
  'Austria',
  'Belgium',
  'Brazil',
  'Canada',
  'Chile',
  'Denmark',
  'Finland',
  'France',
  'Germany',
].map(label => ({ value: label.toLowerCase(), label }));

/** Open Country and type "au" in Search: the list narrows to Australia and Austria, and once typing pauses a screen reader hears "2 results". Type "xyz": the list shows Nothing matches. Tab moves from the field to the list. The field and the message sit outside the `SelectList`, the listbox. */
export const Search: StoryFn<typeof meta> = () => {
  const [query, setQuery] = useState('');
  const shown = COUNTRIES.filter(node => node.label.toLowerCase().includes(query.toLowerCase()));
  const items = () => shown;

  const handleQueryChange = (event: ChangeEvent<HTMLInputElement>) =>
    setQuery(event.currentTarget.value);

  return (
    <SelectRoot items={items} query={query} positioning={positioning} data-testid='select-search'>
      <SelectTrigger aria-label='Country'>
        <SelectValueText placeholder='Country' />
        <ChevronDown />
      </SelectTrigger>
      <Portal>
        <SelectPositioner>
          <SelectContent>
            <input
              aria-label='Search'
              placeholder='Search...'
              value={query}
              onChange={handleQueryChange}
            />
            <SelectList>
              {shown.map(node => (
                <SelectItem key={node.value} value={node.value}>
                  <SelectItemText>{node.label}</SelectItemText>
                  <SelectItemIndicator>
                    <Check />
                  </SelectItemIndicator>
                </SelectItem>
              ))}
            </SelectList>
            <SelectEmpty>Nothing matches</SelectEmpty>
          </SelectContent>
        </SelectPositioner>
      </Portal>
    </SelectRoot>
  );
};

const HOSTS: PathNode[] = Array.from({ length: 60 }, (_, i) => ({
  value: `host-${i + 1}`,
  label: `host-${String(i + 1).padStart(2, '0')}.example.com`,
}));
const PAGE = 15;

/** Open Host and hold Down Arrow: on the last row the next 15 hosts load, while the status line says Loading more... and the list is `aria-busy`. Sixty hosts load in four pages. */
export const LoadMore: StoryFn<typeof meta> = () => {
  const [count, setCount] = useState(PAGE);
  const [status, setStatus] = useState<ListStatus>('idle');
  const shown = HOSTS.slice(0, count);
  const items = () => shown;

  const handleLoadMore = () => {
    if (count >= HOSTS.length) return;
    setStatus('loading');
    setTimeout(() => {
      setCount(current => current + PAGE);
      setStatus('idle');
    }, 800);
  };

  return (
    <SelectRoot
      items={items}
      onLoadMore={handleLoadMore}
      status={status}
      positioning={positioning}
      data-testid='select-hosts'
    >
      <SelectTrigger aria-label='Host'>
        <SelectValueText placeholder='Host' />
        <ChevronDown />
      </SelectTrigger>
      <Portal>
        <SelectPositioner>
          <SelectContent>
            <SelectList>
              {shown.map(node => (
                <SelectItem key={node.value} value={node.value}>
                  <SelectItemText>{node.label}</SelectItemText>
                  <SelectItemIndicator>
                    <Check />
                  </SelectItemIndicator>
                </SelectItem>
              ))}
            </SelectList>
            <SelectStatus>
              {status === 'loading' ? 'Loading more...' : `${shown.length} of ${HOSTS.length}`}
            </SelectStatus>
          </SelectContent>
        </SelectPositioner>
      </Portal>
    </SelectRoot>
  );
};
