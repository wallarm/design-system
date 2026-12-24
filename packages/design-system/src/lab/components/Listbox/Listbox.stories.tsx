import { type ChangeEvent, Fragment, useState } from 'react';

import type { AsyncOptionsLoad } from '@wallarm-org/behaviors';
import { useAsyncOptions } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { AgentGlyph } from '../../../components/AgentGlyph';
import { Input } from '../../../components/Input';
import { createListCollection } from '../../../components/Select';
import { HStack, VStack } from '../../../components/Stack';
import { LayoutGrid, LayoutTemplate, Pen, Search } from '../../../icons';
import * as DS from '../../../index';
import { cn } from '../../../utils/cn';
import {
  Listbox,
  ListboxDescription,
  ListboxGroup,
  ListboxGroupLabel,
  ListboxHint,
  ListboxIndicator,
  ListboxItem,
  type ListboxItemData,
  ListboxLabel,
  ListboxSeparator,
} from './index';

const DESCRIPTION = [
  'The lab Listbox (behaviors `listbox` primitive): a list of options on the page, each drawn exactly like a `Select` option, holding one value — `string | null`, or `string[]` with `multiple`.',
  'New widget, no DS counterpart: a named `role="listbox"` with one tab stop (roving focus, no `aria-activedescendant`). Arrows move focus, typing jumps to an option, click / Space / Enter select; with `multiple`, Shift+click or Shift+arrow select a range and Ctrl/Cmd+A selects all.',
  'Virtualized (`Virtualized`, `VirtualizedMeasured`; lab-only): with `items` and `virtual` only the rows in view render (each measured; estimate 33 px, a row and its gap, overscan 4), while focus, typeahead, Shift ranges and Ctrl/Cmd+A run over every item; focus waits for an unmounted row to mount. Unlike a non-virtual Listbox: groups and separators are not windowed, the rows are flat (R91), and the Listbox itself is the scroller. PageUp / PageDown move ±10, virtual or not (R85).',
  'Find in page (`FindInPage`; lab-only, UI SDK’s `findable`): with `virtual={{ findable: true }}` the browser’s find (Ctrl/Cmd+F) also matches the rows out of view, in Chromium: a match scrolls its row into the middle and marks it `data-found` until the next press or key. Elsewhere the rows render as with `virtual`.',
  'Infinite scroll (`InfiniteScroll`; lab-only, UI SDK’s `onLoadMore` and `status` as on the lab Select, no DS oracle): pages of 50 load as focus reaches the last row by a key or the list scrolls within 40 px of its end, once per page (again only after an error). While a page loads, three outline rows follow the last row; a failed page shows `Couldn’t load` and a Retry, both in FilterCascade’s lazy-level look.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Listbox',
  component: Listbox,
  subcomponents: {
    ListboxItem,
    ListboxLabel,
    ListboxDescription,
    ListboxHint,
    ListboxIndicator,
    ListboxGroup,
    ListboxGroupLabel,
    ListboxSeparator,
  },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof Listbox>;

export default meta;

type Story = StoryFn<typeof meta>;

const skills = [
  { label: 'React', value: 'react', icon: LayoutGrid, category: 'Frontend' },
  { label: 'Vue', value: 'vue', icon: LayoutTemplate, category: 'Frontend' },
  { label: 'Angular', value: 'angular', icon: Search, category: 'Frontend' },
  { label: 'Node.js', value: 'nodejs', icon: Pen, category: 'Backend' },
  { label: 'Python', value: 'python', icon: LayoutGrid, category: 'Backend' },
  { label: 'Java', value: 'java', icon: LayoutGrid, category: 'Backend' },
  { label: 'TypeScript', value: 'typescript', icon: LayoutGrid, category: 'Language' },
  { label: 'JavaScript', value: 'javascript', icon: LayoutGrid, category: 'Language' },
  { label: 'SQL', value: 'sql', icon: LayoutGrid, category: 'Database' },
  { label: 'MongoDB', value: 'mongodb', icon: LayoutGrid, category: 'Database' },
];
const categories = [...new Set(skills.map(skill => skill.category))];
const agents = ['radar', 'sift', 'tune', 'trim', 'lens', 'bard'] as const;

const panel = 'w-300 rounded-12 border border-border-primary-light bg-bg-surface-2';
const label = 'text-xs text-text-secondary mb-8';

/** Single: one selected option or none; a disabled option is skipped. */
export const Basic: Story = () => (
  <Listbox data-testid='listbox' aria-label='Skill' className={panel}>
    {skills.map(skill => (
      <ListboxItem key={skill.value} value={skill.value} disabled={skill.value === 'angular'}>
        <ListboxLabel>{skill.label}</ListboxLabel>
        <ListboxIndicator />
      </ListboxItem>
    ))}
  </Listbox>
);

/** `multiple`: a `Checkmark` per option; Shift+click / Shift+arrow ranges, Ctrl/Cmd+A selects all. */
export const Multiple: Story = () => (
  <Listbox
    data-testid='listbox'
    aria-label='Skills'
    multiple
    defaultValue={['react', 'vue', 'python']}
    className={panel}
  >
    {skills.map(skill => (
      <ListboxItem key={skill.value} value={skill.value}>
        <skill.icon />
        <ListboxLabel>{skill.label}</ListboxLabel>
        <ListboxIndicator />
      </ListboxItem>
    ))}
  </Listbox>
);

/** Groups with labels; arrows run across them as one list. Descriptions wrap under the text. */
export const Grouped: Story = () => (
  <Listbox data-testid='listbox' aria-label='Skills' defaultValue='typescript' className={panel}>
    {categories.map(category => (
      <ListboxGroup key={category}>
        <ListboxGroupLabel>{category}</ListboxGroupLabel>
        {skills
          .filter(skill => skill.category === category)
          .map(skill => (
            <ListboxItem key={skill.value} value={skill.value}>
              <ListboxLabel>{skill.label}</ListboxLabel>
              {category === 'Language' && <ListboxDescription>Language</ListboxDescription>}
              <ListboxIndicator />
            </ListboxItem>
          ))}
      </ListboxGroup>
    ))}
  </Listbox>
);

/** A separator after the fourth option, and a right-side hint (a count) on each. */
export const WithSeparatorAndHints: Story = () => (
  <Listbox data-testid='listbox' aria-label='Skill' className={panel}>
    {skills.map((skill, index) => (
      <Fragment key={skill.value}>
        <ListboxItem value={skill.value}>
          <ListboxLabel>{skill.label}</ListboxLabel>
          <ListboxHint>{(index + 1) * 3}</ListboxHint>
          <ListboxIndicator />
        </ListboxItem>
        {index === 3 && <ListboxSeparator />}
      </Fragment>
    ))}
  </Listbox>
);

/** An agent's glyph leads its option at its own 20 px. */
export const WithAgents: Story = () => (
  <Listbox data-testid='listbox' aria-label='Agent' defaultValue='radar' className={panel}>
    {agents.map(agent => (
      <ListboxItem key={agent} value={agent}>
        <AgentGlyph agent={agent} size={20} />
        <ListboxLabel>{agent[0]?.toUpperCase() + agent.slice(1)}</ListboxLabel>
        <ListboxIndicator />
      </ListboxItem>
    ))}
  </Listbox>
);

/** SelectOption's `variant`s. */
export const Variants: Story = () => (
  <Listbox data-testid='listbox' aria-label='Action' className={panel}>
    <ListboxItem value='keep'>
      <ListboxLabel>Default</ListboxLabel>
    </ListboxItem>
    <ListboxItem value='promote' variant='brand'>
      <ListboxLabel>Brand</ListboxLabel>
    </ListboxItem>
    <ListboxItem value='remove' variant='destructive'>
      <ListboxLabel>Destructive</ListboxLabel>
    </ListboxItem>
  </Listbox>
);

/** A disabled listbox: every option is out and there is no tab stop. */
export const Disabled: Story = () => (
  <Listbox data-testid='listbox' aria-label='Skill' disabled defaultValue='react' className={panel}>
    {skills.slice(0, 4).map(skill => (
      <ListboxItem key={skill.value} value={skill.value}>
        <ListboxLabel>{skill.label}</ListboxLabel>
        <ListboxIndicator />
      </ListboxItem>
    ))}
  </Listbox>
);

/** `onValueChange={setValue}` just works: the value comes first, `details` second. */
export const Controlled: Story = () => {
  const [value, setValue] = useState<string | null>('vue');

  return (
    <VStack>
      <p data-testid='listbox-value'>Selected: {value ?? 'none'}</p>
      <Listbox
        data-testid='listbox'
        aria-label='Skill'
        value={value}
        onValueChange={setValue}
        className={panel}
      >
        {skills.slice(0, 5).map(skill => (
          <ListboxItem key={skill.value} value={skill.value}>
            <ListboxLabel>{skill.label}</ListboxLabel>
            <ListboxIndicator />
          </ListboxItem>
        ))}
      </Listbox>
    </VStack>
  );
};

/** A search field filters the options; the selection keeps a key whose option is filtered out. */
export const WithSearch: Story = () => {
  const [query, setQuery] = useState('');
  const [value, setValue] = useState<string[]>(['react']);
  const shown = skills.filter(skill => skill.label.toLowerCase().includes(query.toLowerCase()));

  const handleQuery = (event: ChangeEvent<HTMLInputElement>) => setQuery(event.target.value);

  return (
    <VStack>
      <Input
        data-testid='listbox-search'
        aria-label='Search skills'
        placeholder='Search'
        value={query}
        onChange={handleQuery}
      />
      <p data-testid='listbox-value'>Selected: {value.join(', ') || 'none'}</p>
      <Listbox
        data-testid='listbox'
        aria-label='Skills'
        multiple
        value={value}
        onValueChange={setValue}
        className={panel}
      >
        {shown.map(skill => (
          <ListboxItem key={skill.value} value={skill.value}>
            <ListboxLabel>{skill.label}</ListboxLabel>
            <ListboxIndicator />
          </ListboxItem>
        ))}
      </Listbox>
    </VStack>
  );
};

/** The lab Listbox next to today's `Select` (open it): the same option look, on the page. */
export const NextToSelect: Story = () => {
  const collection = createListCollection({
    items: skills.slice(0, 5),
    isItemDisabled: item => item.value === 'angular',
  });

  return (
    <HStack gap={32} align='start'>
      <div data-testid='lab'>
        <p className={label}>Lab Listbox</p>
        <Listbox data-testid='listbox' aria-label='Skill' defaultValue='vue' className={panel}>
          {collection.items.map(skill => (
            <ListboxItem key={skill.value} value={skill.value} disabled={skill.value === 'angular'}>
              <ListboxLabel>{skill.label}</ListboxLabel>
              <ListboxIndicator />
            </ListboxItem>
          ))}
        </Listbox>
      </div>
      <div data-testid='ds' className='w-300'>
        <p className={label}>DS Select</p>
        {/* DS half by hand: the Select of components/Select, the DS part a listbox replaces */}
        <DS.Select collection={collection} defaultValue={['vue']} data-testid='select'>
          <DS.SelectButton />
          <DS.SelectPositioner>
            <DS.SelectContent>
              {collection.items.map(skill => (
                <DS.SelectOption key={skill.value} item={skill}>
                  <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                  <DS.SelectOptionIndicator />
                </DS.SelectOption>
              ))}
            </DS.SelectContent>
          </DS.SelectPositioner>
        </DS.Select>
      </div>
    </HStack>
  );
};

// UI SDK's virtual list data: 10 000 options, Item 1..10000.
const tenThousand: ListboxItemData[] = Array.from({ length: 10000 }, (_, i) => ({
  value: `item-${i + 1}`,
  label: `Item ${i + 1}`,
}));
// One to four lines of description, in turn.
const SENTENCE = 'Measured as it renders in the list.';
const measured: ListboxItemData[] = tenThousand.map((item, i) => ({
  ...item,
  description: Array.from({ length: (i % 4) + 1 }, () => SENTENCE).join(' '),
}));

/**
 * `virtual` with `items` and no children: the Listbox is the scroller (give it a max height) and
 * renders only the rows in view. Ctrl/Cmd+A, Shift ranges, typeahead and PageUp / PageDown (±10,
 * R85) run over all 10 000; the tab stop's row stays rendered while scrolled away (R89).
 */
export const Virtualized: Story = () => {
  const [value, setValue] = useState<string[]>([]);

  return (
    <VStack>
      <Listbox
        data-testid='listbox'
        aria-label='Items'
        multiple
        items={tenThousand}
        value={value}
        onValueChange={setValue}
        virtual
        className={cn(panel, 'max-h-320')}
      />
      <p data-testid='selected-count'>{value.length} selected</p>
    </VStack>
  );
};

/** Rows of one to four lines: each is measured once it renders, so the window keeps its place. */
export const VirtualizedMeasured: Story = () => (
  <Listbox
    data-testid='listbox'
    aria-label='Items'
    items={measured}
    virtual
    className={cn(panel, 'max-h-320')}
  />
);

const PAGE_SIZE = 50;
// A fake server: the 10 000 options, 50 a page, 400 ms each; an aborted request never answers.
const fetchPage: AsyncOptionsLoad<ListboxItemData> = (_query, { signal, page }) =>
  new Promise(resolve => {
    const timer = setTimeout(() => {
      const start = page * PAGE_SIZE;
      resolve({
        items: tenThousand.slice(start, start + PAGE_SIZE),
        hasMore: start + PAGE_SIZE < tenThousand.length,
      });
    }, 400);
    signal.addEventListener('abort', () => clearTimeout(timer));
  });

/**
 * Paged loading (UI SDK's `onLoadMore` and `status`, with `useAsyncOptions`): the 10 000 options
 * arrive 50 at a time. Focus on the last row (a key) or a scroll within 40 px of the end asks for
 * the next page once; while it loads, three outline rows follow the last row.
 */
export const InfiniteScroll: Story = () => {
  const pages = useAsyncOptions(fetchPage, { immediate: true });

  return (
    <Listbox
      data-testid='listbox'
      aria-label='Items'
      items={pages.items}
      virtual
      status={pages.status}
      onLoadMore={pages.loadMore}
      className={cn(panel, 'max-h-320')}
    />
  );
};

const FINDABLE = { findable: true };

/**
 * `virtual={{ findable: true }}` (UI SDK's `findable`): Ctrl/Cmd+F finds `Item 7500` though only
 * the rows in view render; in Chromium the match scrolls its row to the middle (`data-found` until
 * the next press or key). No DS oracle.
 */
export const FindInPage: Story = () => (
  <Listbox
    data-testid='listbox'
    aria-label='Items'
    items={tenThousand}
    virtual={FINDABLE}
    className={cn(panel, 'max-h-320')}
  />
);
