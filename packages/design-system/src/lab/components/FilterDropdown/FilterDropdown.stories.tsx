import { useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { AgentGlyph } from '../../../components/AgentGlyph';
import { Button } from '../../../components/Button';
import { SearchInput } from '../../../components/SearchInput';
import {
  SegmentedTabs,
  SegmentedTabsList,
  SegmentedTabsTrigger,
} from '../../../components/SegmentedTabs';
import * as DS from '../../../index';
import { CAST } from '../../../lib/agent-characters/data.gen';
import { createListCollection } from '../Select/collection';
import {
  FilterDropdown,
  FilterDropdownAllOption,
  FilterDropdownClear,
  FilterDropdownContent,
  FilterDropdownEmpty,
  FilterDropdownFooter,
  FilterDropdownGroup,
  FilterDropdownGroupLabel,
  FilterDropdownOption,
  FilterDropdownSearch,
  FilterDropdownSelected,
  FilterDropdownTrigger,
  type FilterDropdownValueChangeDetails,
  useFilterDropdown,
} from './index';

const DESCRIPTION = [
  'The lab FilterDropdown, on the lab Select (behaviors `select`): the same look, parts and behavior as DS. «All» is the kernel sentinel row (`clears`) and the "Selected" rows are its alias rows (`alias`), so no value mapping sits between the menu and the consumer; the pill is `filterPillRecipe`.',
  'A lightweight filter for a list or table toolbar: a 36px trigger that opens a menu and narrows the list by one attribute. Picks apply at once — there is no Apply step.',
  'Single mode is for exclusive values and starts with «All …», which is also the reset; multi mode ticks several values that are OR-ed and clears with the ✕. From eight options the menu gains a search, and in multi mode a "Selected" section on top.',
  'Reach for `Select` inside forms, and for `FilterInput` when the query combines several attributes and operators.',
].join(' ');

interface Item {
  value: string;
  label: string;
  count?: number;
  category?: string;
}

const environments: Item[] = [
  { value: 'production', label: 'Production' },
  { value: 'pre-production', label: 'Pre-production' },
  { value: 'staging', label: 'Staging' },
  { value: 'development', label: 'Development' },
];

const types: Item[] = [
  { value: 'lua', label: 'Lua', count: 12 },
  { value: 'wasm', label: 'WASM', count: 4 },
  { value: 'plugin', label: 'Plugin', count: 7 },
];

const letters: Item[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'].map(
  (letter, index) => ({
    value: letter.toLowerCase(),
    label: `Scope ${letter}`,
    count: (index * 7) % 23,
    category: index < 6 ? 'Group 1' : 'Group 2',
  }),
);

const longLabels: Item[] = [
  { value: 'eu', label: 'Europe — Frankfurt (eu-central-1) primary cluster' },
  { value: 'us', label: 'United States — North Virginia (us-east-1) failover cluster' },
  { value: 'ap', label: 'Asia Pacific — Singapore (ap-southeast-1)' },
];

/**
 * The searchable menu, for collections of 8 options or more. `useFilterDropdown().groups` is only
 * readable inside `FilterDropdown`, so it has to be a child component: it follows the search.
 * Under 8 options there is no search, and the stories list the options directly.
 */
const Menu = () => {
  const { groups } = useFilterDropdown<Item>();

  return (
    <FilterDropdownContent>
      <FilterDropdownSearch />
      <FilterDropdownAllOption />
      <FilterDropdownSelected<Item>>
        {item => <FilterDropdownOption item={item}>{item.label}</FilterDropdownOption>}
      </FilterDropdownSelected>
      {groups.map(([group, items]) => (
        <FilterDropdownGroup key={group}>
          {group && <FilterDropdownGroupLabel>{group}</FilterDropdownGroupLabel>}
          {items.map(item => (
            <FilterDropdownOption key={item.value} item={item}>
              {item.label}
            </FilterDropdownOption>
          ))}
        </FilterDropdownGroup>
      ))}
      <FilterDropdownEmpty />
      <FilterDropdownFooter />
    </FilterDropdownContent>
  );
};

const meta = {
  title: 'Behaviors/Components/FilterDropdown',
  component: FilterDropdown,
  subcomponents: {
    FilterDropdownTrigger,
    FilterDropdownClear,
    FilterDropdownContent,
    FilterDropdownSearch,
    FilterDropdownAllOption,
    FilterDropdownSelected,
    FilterDropdownGroup,
    FilterDropdownGroupLabel,
    FilterDropdownOption,
    FilterDropdownEmpty,
    FilterDropdownFooter,
  },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
  argTypes: {
    collection: { control: false },
    value: { control: false },
    defaultValue: { control: false },
    onValueChange: { control: false },
    filterFn: { control: false },
    label: { control: 'text' },
    allLabel: { control: 'text' },
    multiple: { control: 'boolean' },
    searchThreshold: { control: 'number' },
  },
} satisfies Meta<typeof FilterDropdown>;

export default meta;

const label = 'text-xs text-text-secondary mb-8';
/** DS `Menu`: a child component for the same reason. */
const DsMenu = () => {
  const { groups } = DS.useFilterDropdown<Item>();

  return (
    <DS.FilterDropdownContent>
      <DS.FilterDropdownSearch />
      <DS.FilterDropdownAllOption />
      <DS.FilterDropdownSelected<Item>>
        {item => <DS.FilterDropdownOption item={item}>{item.label}</DS.FilterDropdownOption>}
      </DS.FilterDropdownSelected>
      {groups.map(([group, items]) => (
        <DS.FilterDropdownGroup key={group}>
          {group && <DS.FilterDropdownGroupLabel>{group}</DS.FilterDropdownGroupLabel>}
          {items.map(item => (
            <DS.FilterDropdownOption key={item.value} item={item}>
              {item.label}
            </DS.FilterDropdownOption>
          ))}
        </DS.FilterDropdownGroup>
      ))}
      <DS.FilterDropdownEmpty />
      <DS.FilterDropdownFooter />
    </DS.FilterDropdownContent>
  );
};

/**
 * Single mode: the trigger reads «All …» while unset and the picked value once set; picking closes
 * the menu. Analytics ids go on the parts that render the real targets — here the trigger.
 */
export const Default: StoryFn<typeof FilterDropdown> = () => (
  <div className='flex flex-col items-start gap-32'>
    <div data-testid='lab' className='w-full'>
      <p className={label}>Lab</p>
      <FilterDropdown
        label='Environment'
        allLabel='All environments'
        collection={createListCollection({ items: environments })}
        data-testid='filter-dropdown'
      >
        <FilterDropdownTrigger data-analytics-id='ENV_FILTER' />
        <FilterDropdownContent>
          <FilterDropdownAllOption />
          <FilterDropdownGroup>
            {environments.map(item => (
              <FilterDropdownOption key={item.value} item={item}>
                {item.label}
              </FilterDropdownOption>
            ))}
          </FilterDropdownGroup>
        </FilterDropdownContent>
      </FilterDropdown>
    </div>
    {/* DS: Default (from components/FilterDropdown/FilterDropdown.stories.tsx) */}
    <div data-testid='ds' className='w-full'>
      <p className={label}>DS</p>
      <DS.FilterDropdown
        label='Environment'
        allLabel='All environments'
        collection={DS.createListCollection({ items: environments })}
        data-testid='filter-dropdown'
      >
        <DS.FilterDropdownTrigger data-analytics-id='ENV_FILTER' />
        <DS.FilterDropdownContent>
          <DS.FilterDropdownAllOption />
          <DS.FilterDropdownGroup>
            {environments.map(item => (
              <DS.FilterDropdownOption key={item.value} item={item}>
                {item.label}
              </DS.FilterDropdownOption>
            ))}
          </DS.FilterDropdownGroup>
        </DS.FilterDropdownContent>
      </DS.FilterDropdown>
    </div>
  </div>
);

/**
 * Multi mode: checkboxes, OR-ed, the menu stays open. The trigger shows the name with the value or
 * a count, and the ✕ (or Backspace on the trigger) clears. Pass your own `FilterDropdownClear` as
 * the trigger's child to put an analytics id on the ✕.
 */
export const Multi: StoryFn<typeof FilterDropdown> = () => (
  <div className='flex flex-col items-start gap-32'>
    <div data-testid='lab' className='w-full'>
      <p className={label}>Lab</p>
      <FilterDropdown
        label='Type'
        multiple
        collection={createListCollection({ items: types })}
        defaultValue={['lua']}
        data-testid='filter-dropdown'
      >
        <FilterDropdownTrigger data-analytics-id='TYPE_FILTER'>
          <FilterDropdownClear data-analytics-id='TYPE_FILTER_CLEAR' />
        </FilterDropdownTrigger>
        <FilterDropdownContent>
          <FilterDropdownGroup>
            {types.map(item => (
              <FilterDropdownOption key={item.value} item={item}>
                {item.label}
              </FilterDropdownOption>
            ))}
          </FilterDropdownGroup>
          <FilterDropdownFooter />
        </FilterDropdownContent>
      </FilterDropdown>
    </div>
    {/* DS: Multi (from components/FilterDropdown/FilterDropdown.stories.tsx) */}
    <div data-testid='ds' className='w-full'>
      <p className={label}>DS</p>
      <DS.FilterDropdown
        label='Type'
        multiple
        collection={DS.createListCollection({ items: types })}
        defaultValue={['lua']}
        data-testid='filter-dropdown'
      >
        <DS.FilterDropdownTrigger data-analytics-id='TYPE_FILTER'>
          <DS.FilterDropdownClear data-analytics-id='TYPE_FILTER_CLEAR' />
        </DS.FilterDropdownTrigger>
        <DS.FilterDropdownContent>
          <DS.FilterDropdownGroup>
            {types.map(item => (
              <DS.FilterDropdownOption key={item.value} item={item}>
                {item.label}
              </DS.FilterDropdownOption>
            ))}
          </DS.FilterDropdownGroup>
          <DS.FilterDropdownFooter />
        </DS.FilterDropdownContent>
      </DS.FilterDropdown>
    </div>
  </div>
);

const agents = CAST.map(({ id, name }) => ({ value: id, label: name }));
/**
 * Filter by agent: each option leads with the agent's 16 px glyph through `icon`, and in single
 * mode the trigger's `renderIcon` puts the picked agent's glyph before its name. Multi keeps the
 * text forms.
 */
export const Agent: StoryFn<typeof FilterDropdown> = () => {
  // DS: Agent (from components/FilterDropdown/FilterDropdown.stories.tsx)
  const renderAgentGlyph = (item: (typeof agents)[number]) => (
    <DS.AgentGlyph agent={item.value} size={16} />
  );

  return (
    <div className='flex flex-col items-start gap-32'>
      <div data-testid='lab' className='w-full'>
        <p className={label}>Lab</p>
        <div className='flex gap-8'>
          <FilterDropdown
            label='Agent'
            allLabel='All agents'
            collection={createListCollection({ items: agents })}
            defaultValue={['radar']}
            data-testid='filter-dropdown-single'
          >
            <FilterDropdownTrigger
              renderIcon={(item: (typeof agents)[number]) => (
                <AgentGlyph agent={item.value} size={16} />
              )}
            />
            <FilterDropdownContent>
              <FilterDropdownAllOption />
              {agents.map(item => (
                <FilterDropdownOption
                  key={item.value}
                  item={item}
                  icon={<AgentGlyph agent={item.value} size={16} />}
                >
                  {item.label}
                </FilterDropdownOption>
              ))}
            </FilterDropdownContent>
          </FilterDropdown>
          <FilterDropdown
            label='Agent'
            multiple
            collection={createListCollection({ items: agents })}
            defaultValue={['sift']}
            data-testid='filter-dropdown-multi'
          >
            <FilterDropdownTrigger />
            <FilterDropdownContent>
              {agents.map(item => (
                <FilterDropdownOption
                  key={item.value}
                  item={item}
                  icon={<AgentGlyph agent={item.value} size={16} />}
                >
                  {item.label}
                </FilterDropdownOption>
              ))}
              <FilterDropdownFooter />
            </FilterDropdownContent>
          </FilterDropdown>
        </div>
      </div>
      <div data-testid='ds' className='w-full'>
        <p className={label}>DS</p>
        <div className='flex gap-8'>
          <DS.FilterDropdown
            label='Agent'
            allLabel='All agents'
            collection={DS.createListCollection({ items: agents })}
            defaultValue={['radar']}
            data-testid='filter-dropdown-single'
          >
            <DS.FilterDropdownTrigger renderIcon={renderAgentGlyph} />
            <DS.FilterDropdownContent>
              <DS.FilterDropdownAllOption />
              {agents.map(item => (
                <DS.FilterDropdownOption
                  key={item.value}
                  item={item}
                  icon={<DS.AgentGlyph agent={item.value} size={16} />}
                >
                  {item.label}
                </DS.FilterDropdownOption>
              ))}
            </DS.FilterDropdownContent>
          </DS.FilterDropdown>
          <DS.FilterDropdown
            label='Agent'
            multiple
            collection={DS.createListCollection({ items: agents })}
            defaultValue={['sift']}
            data-testid='filter-dropdown-multi'
          >
            <DS.FilterDropdownTrigger />
            <DS.FilterDropdownContent>
              {agents.map(item => (
                <DS.FilterDropdownOption
                  key={item.value}
                  item={item}
                  icon={<DS.AgentGlyph agent={item.value} size={16} />}
                >
                  {item.label}
                </DS.FilterDropdownOption>
              ))}
              <DS.FilterDropdownFooter />
            </DS.FilterDropdownContent>
          </DS.FilterDropdown>
        </div>
      </div>
    </div>
  );
};

/** Every form the trigger takes: dashed while unset, solid with a shadow once set. */
export const LabelForms: StoryFn<typeof FilterDropdown> = () => (
  <div className='flex flex-col items-start gap-32'>
    <div data-testid='lab' className='w-full'>
      <p className={label}>Lab</p>
      <div className='flex flex-col gap-12'>
        <div className='flex items-center gap-16'>
          <p className='sb-annotation w-160'>single, unset</p>
          <FilterDropdown
            label='Type'
            allLabel='All types'
            collection={createListCollection({ items: types })}
            defaultValue={[]}
            data-testid='single-unset'
          >
            <FilterDropdownTrigger />
            <FilterDropdownContent>
              <FilterDropdownAllOption />
              <FilterDropdownGroup>
                {types.map(item => (
                  <FilterDropdownOption key={item.value} item={item}>
                    {item.label}
                  </FilterDropdownOption>
                ))}
              </FilterDropdownGroup>
            </FilterDropdownContent>
          </FilterDropdown>
        </div>
        <div className='flex items-center gap-16'>
          <p className='sb-annotation w-160'>single, set</p>
          <FilterDropdown
            label='Type'
            allLabel='All types'
            collection={createListCollection({ items: types })}
            defaultValue={['wasm']}
            data-testid='single-set'
          >
            <FilterDropdownTrigger />
            <FilterDropdownContent>
              <FilterDropdownAllOption />
              <FilterDropdownGroup>
                {types.map(item => (
                  <FilterDropdownOption key={item.value} item={item}>
                    {item.label}
                  </FilterDropdownOption>
                ))}
              </FilterDropdownGroup>
            </FilterDropdownContent>
          </FilterDropdown>
        </div>
        <div className='flex items-center gap-16'>
          <p className='sb-annotation w-160'>multi, unset</p>
          <FilterDropdown
            label='Type'
            allLabel='All types'
            multiple
            collection={createListCollection({ items: types })}
            defaultValue={[]}
            data-testid='multi-unset'
          >
            <FilterDropdownTrigger />
            <FilterDropdownContent>
              <FilterDropdownGroup>
                {types.map(item => (
                  <FilterDropdownOption key={item.value} item={item}>
                    {item.label}
                  </FilterDropdownOption>
                ))}
              </FilterDropdownGroup>
              <FilterDropdownFooter />
            </FilterDropdownContent>
          </FilterDropdown>
        </div>
        <div className='flex items-center gap-16'>
          <p className='sb-annotation w-160'>multi, one value</p>
          <FilterDropdown
            label='Type'
            allLabel='All types'
            multiple
            collection={createListCollection({ items: types })}
            defaultValue={['lua']}
            data-testid='multi-one'
          >
            <FilterDropdownTrigger />
            <FilterDropdownContent>
              <FilterDropdownGroup>
                {types.map(item => (
                  <FilterDropdownOption key={item.value} item={item}>
                    {item.label}
                  </FilterDropdownOption>
                ))}
              </FilterDropdownGroup>
              <FilterDropdownFooter />
            </FilterDropdownContent>
          </FilterDropdown>
        </div>
        <div className='flex items-center gap-16'>
          <p className='sb-annotation w-160'>multi, several values</p>
          <FilterDropdown
            label='Type'
            allLabel='All types'
            multiple
            collection={createListCollection({ items: types })}
            defaultValue={['lua', 'wasm', 'plugin']}
            data-testid='multi-many'
          >
            <FilterDropdownTrigger />
            <FilterDropdownContent>
              <FilterDropdownGroup>
                {types.map(item => (
                  <FilterDropdownOption key={item.value} item={item}>
                    {item.label}
                  </FilterDropdownOption>
                ))}
              </FilterDropdownGroup>
              <FilterDropdownFooter />
            </FilterDropdownContent>
          </FilterDropdown>
        </div>
      </div>
    </div>
    {/* DS: LabelForms (from components/FilterDropdown/FilterDropdown.stories.tsx) */}
    <div data-testid='ds' className='w-full'>
      <p className={label}>DS</p>
      <div className='flex flex-col gap-12'>
        <div className='flex items-center gap-16'>
          <p className='sb-annotation w-160'>single, unset</p>
          <DS.FilterDropdown
            label='Type'
            allLabel='All types'
            collection={DS.createListCollection({ items: types })}
            defaultValue={[]}
            data-testid='single-unset'
          >
            <DS.FilterDropdownTrigger />
            <DS.FilterDropdownContent>
              <DS.FilterDropdownAllOption />
              <DS.FilterDropdownGroup>
                {types.map(item => (
                  <DS.FilterDropdownOption key={item.value} item={item}>
                    {item.label}
                  </DS.FilterDropdownOption>
                ))}
              </DS.FilterDropdownGroup>
            </DS.FilterDropdownContent>
          </DS.FilterDropdown>
        </div>
        <div className='flex items-center gap-16'>
          <p className='sb-annotation w-160'>single, set</p>
          <DS.FilterDropdown
            label='Type'
            allLabel='All types'
            collection={DS.createListCollection({ items: types })}
            defaultValue={['wasm']}
            data-testid='single-set'
          >
            <DS.FilterDropdownTrigger />
            <DS.FilterDropdownContent>
              <DS.FilterDropdownAllOption />
              <DS.FilterDropdownGroup>
                {types.map(item => (
                  <DS.FilterDropdownOption key={item.value} item={item}>
                    {item.label}
                  </DS.FilterDropdownOption>
                ))}
              </DS.FilterDropdownGroup>
            </DS.FilterDropdownContent>
          </DS.FilterDropdown>
        </div>
        <div className='flex items-center gap-16'>
          <p className='sb-annotation w-160'>multi, unset</p>
          <DS.FilterDropdown
            label='Type'
            allLabel='All types'
            multiple
            collection={DS.createListCollection({ items: types })}
            defaultValue={[]}
            data-testid='multi-unset'
          >
            <DS.FilterDropdownTrigger />
            <DS.FilterDropdownContent>
              <DS.FilterDropdownGroup>
                {types.map(item => (
                  <DS.FilterDropdownOption key={item.value} item={item}>
                    {item.label}
                  </DS.FilterDropdownOption>
                ))}
              </DS.FilterDropdownGroup>
              <DS.FilterDropdownFooter />
            </DS.FilterDropdownContent>
          </DS.FilterDropdown>
        </div>
        <div className='flex items-center gap-16'>
          <p className='sb-annotation w-160'>multi, one value</p>
          <DS.FilterDropdown
            label='Type'
            allLabel='All types'
            multiple
            collection={DS.createListCollection({ items: types })}
            defaultValue={['lua']}
            data-testid='multi-one'
          >
            <DS.FilterDropdownTrigger />
            <DS.FilterDropdownContent>
              <DS.FilterDropdownGroup>
                {types.map(item => (
                  <DS.FilterDropdownOption key={item.value} item={item}>
                    {item.label}
                  </DS.FilterDropdownOption>
                ))}
              </DS.FilterDropdownGroup>
              <DS.FilterDropdownFooter />
            </DS.FilterDropdownContent>
          </DS.FilterDropdown>
        </div>
        <div className='flex items-center gap-16'>
          <p className='sb-annotation w-160'>multi, several values</p>
          <DS.FilterDropdown
            label='Type'
            allLabel='All types'
            multiple
            collection={DS.createListCollection({ items: types })}
            defaultValue={['lua', 'wasm', 'plugin']}
            data-testid='multi-many'
          >
            <DS.FilterDropdownTrigger />
            <DS.FilterDropdownContent>
              <DS.FilterDropdownGroup>
                {types.map(item => (
                  <DS.FilterDropdownOption key={item.value} item={item}>
                    {item.label}
                  </DS.FilterDropdownOption>
                ))}
              </DS.FilterDropdownGroup>
              <DS.FilterDropdownFooter />
            </DS.FilterDropdownContent>
          </DS.FilterDropdown>
        </div>
      </div>
    </div>
  </div>
);

/** Disabled keeps the value readable — the ✕ and the count stay visible, just inert. */
export const States: StoryFn<typeof FilterDropdown> = () => (
  <div className='flex flex-col items-start gap-32'>
    <div data-testid='lab' className='w-full'>
      <p className={label}>Lab</p>
      <div className='flex flex-col gap-12'>
        {(
          [
            ['disabled, unset', false, []],
            ['disabled, single set', false, ['wasm']],
            ['disabled, multi set', true, ['lua', 'wasm']],
          ] as const
        ).map(([caption, multiple, value]) => (
          <div key={caption} className='flex items-center gap-16'>
            <p className='sb-annotation w-160'>{caption}</p>
            <FilterDropdown
              label='Type'
              allLabel='All types'
              multiple={multiple}
              disabled
              collection={createListCollection({ items: types })}
              defaultValue={[...value]}
              data-testid={`disabled-${caption.replace(/\W+/g, '-')}`}
            >
              <FilterDropdownTrigger />
              <FilterDropdownContent>
                <FilterDropdownAllOption />
                <FilterDropdownGroup>
                  {types.map(item => (
                    <FilterDropdownOption key={item.value} item={item}>
                      {item.label}
                    </FilterDropdownOption>
                  ))}
                </FilterDropdownGroup>
                <FilterDropdownFooter />
              </FilterDropdownContent>
            </FilterDropdown>
          </div>
        ))}
      </div>
    </div>
    {/* DS: States (from components/FilterDropdown/FilterDropdown.stories.tsx) */}
    <div data-testid='ds' className='w-full'>
      <p className={label}>DS</p>
      <div className='flex flex-col gap-12'>
        {(
          [
            ['disabled, unset', false, []],
            ['disabled, single set', false, ['wasm']],
            ['disabled, multi set', true, ['lua', 'wasm']],
          ] as const
        ).map(([caption, multiple, value]) => (
          <div key={caption} className='flex items-center gap-16'>
            <p className='sb-annotation w-160'>{caption}</p>
            <DS.FilterDropdown
              label='Type'
              allLabel='All types'
              multiple={multiple}
              disabled
              collection={DS.createListCollection({ items: types })}
              defaultValue={[...value]}
              data-testid={`disabled-${caption.replace(/\W+/g, '-')}`}
            >
              <DS.FilterDropdownTrigger />
              <DS.FilterDropdownContent>
                <DS.FilterDropdownAllOption />
                <DS.FilterDropdownGroup>
                  {types.map(item => (
                    <DS.FilterDropdownOption key={item.value} item={item}>
                      {item.label}
                    </DS.FilterDropdownOption>
                  ))}
                </DS.FilterDropdownGroup>
                <DS.FilterDropdownFooter />
              </DS.FilterDropdownContent>
            </DS.FilterDropdown>
          </div>
        ))}
      </div>
    </div>
  </div>
);

/**
 * From `searchThreshold` options (8 by default) the menu gains a search that takes focus on open,
 * and multi mode repeats what was picked in a "Selected" section on top. It is a snapshot: rows
 * stay put while you tick, and it hides while a query is active.
 */
export const WithSearch: StoryFn<typeof FilterDropdown> = () => (
  <div className='flex flex-col items-start gap-32'>
    <div data-testid='lab' className='w-full'>
      <p className={label}>Lab</p>
      <div className='flex gap-8'>
        <FilterDropdown
          label='Scope'
          multiple
          collection={createListCollection({ items: letters })}
          defaultValue={['f', 'c']}
          data-testid='filter-dropdown-multi'
        >
          <FilterDropdownTrigger />
          <Menu />
        </FilterDropdown>
        <FilterDropdown
          label='Scope'
          allLabel='All scopes'
          collection={createListCollection({ items: letters })}
          data-testid='filter-dropdown-single'
        >
          <FilterDropdownTrigger />
          <Menu />
        </FilterDropdown>
      </div>
    </div>
    {/* DS: WithSearch (from components/FilterDropdown/FilterDropdown.stories.tsx) */}
    <div data-testid='ds' className='w-full'>
      <p className={label}>DS</p>
      <div className='flex gap-8'>
        <DS.FilterDropdown
          label='Scope'
          multiple
          collection={DS.createListCollection({ items: letters })}
          defaultValue={['f', 'c']}
          data-testid='filter-dropdown-multi'
        >
          <DS.FilterDropdownTrigger />
          <DsMenu />
        </DS.FilterDropdown>
        <DS.FilterDropdown
          label='Scope'
          allLabel='All scopes'
          collection={DS.createListCollection({ items: letters })}
          data-testid='filter-dropdown-single'
        >
          <DS.FilterDropdownTrigger />
          <DsMenu />
        </DS.FilterDropdown>
      </div>
    </div>
  </div>
);

/** A `groupBy` collection renders one labelled group per entry of `useFilterDropdown().groups`. */
export const Groups: StoryFn<typeof FilterDropdown> = () => (
  <div className='flex flex-col items-start gap-32'>
    <div data-testid='lab' className='w-full'>
      <p className={label}>Lab</p>
      <FilterDropdown
        label='Scope'
        multiple
        collection={createListCollection({ items: letters, groupBy: item => item.category ?? '' })}
        data-testid='filter-dropdown'
      >
        <FilterDropdownTrigger />
        <Menu />
      </FilterDropdown>
    </div>
    {/* DS: Groups (from components/FilterDropdown/FilterDropdown.stories.tsx) */}
    <div data-testid='ds' className='w-full'>
      <p className={label}>DS</p>
      <DS.FilterDropdown
        label='Scope'
        multiple
        collection={DS.createListCollection({
          items: letters,
          groupBy: item => item.category ?? '',
        })}
        data-testid='filter-dropdown'
      >
        <DS.FilterDropdownTrigger />
        <DsMenu />
      </DS.FilterDropdown>
    </div>
  </div>
);

/** `hint` puts secondary text, such as a count, at the right end of a row, before the check. */
export const Hint: StoryFn<typeof FilterDropdown> = () => (
  <div className='flex flex-col items-start gap-32'>
    <div data-testid='lab' className='w-full'>
      <p className={label}>Lab</p>
      <FilterDropdown
        label='Type'
        multiple
        collection={createListCollection({ items: types })}
        data-testid='filter-dropdown'
      >
        <FilterDropdownTrigger />
        <FilterDropdownContent>
          <FilterDropdownGroup>
            {types.map(item => (
              <FilterDropdownOption key={item.value} item={item} hint={item.count}>
                {item.label}
              </FilterDropdownOption>
            ))}
          </FilterDropdownGroup>
          <FilterDropdownFooter />
        </FilterDropdownContent>
      </FilterDropdown>
    </div>
    {/* DS: Hint (from components/FilterDropdown/FilterDropdown.stories.tsx) */}
    <div data-testid='ds' className='w-full'>
      <p className={label}>DS</p>
      <DS.FilterDropdown
        label='Type'
        multiple
        collection={DS.createListCollection({ items: types })}
        data-testid='filter-dropdown'
      >
        <DS.FilterDropdownTrigger />
        <DS.FilterDropdownContent>
          <DS.FilterDropdownGroup>
            {types.map(item => (
              <DS.FilterDropdownOption key={item.value} item={item} hint={item.count}>
                {item.label}
              </DS.FilterDropdownOption>
            ))}
          </DS.FilterDropdownGroup>
          <DS.FilterDropdownFooter />
        </DS.FilterDropdownContent>
      </DS.FilterDropdown>
    </div>
  </div>
);

/**
 * The trigger stops at 180px and ellipsises, with the full value on hover; the menu hugs its
 * options up to 360px and wraps longer ones.
 */
export const LongLabels: StoryFn<typeof FilterDropdown> = () => (
  <div className='flex flex-col items-start gap-32'>
    <div data-testid='lab' className='w-full'>
      <p className={label}>Lab</p>
      <div className='flex gap-8'>
        <FilterDropdown
          label='Region'
          allLabel='All regions'
          collection={createListCollection({ items: longLabels })}
          defaultValue={['us']}
          data-testid='filter-dropdown-single'
        >
          <FilterDropdownTrigger />
          <FilterDropdownContent>
            <FilterDropdownAllOption />
            <FilterDropdownGroup>
              {longLabels.map(item => (
                <FilterDropdownOption key={item.value} item={item}>
                  {item.label}
                </FilterDropdownOption>
              ))}
            </FilterDropdownGroup>
          </FilterDropdownContent>
        </FilterDropdown>
        <FilterDropdown
          label='Deployment region'
          multiple
          collection={createListCollection({ items: longLabels })}
          defaultValue={['eu']}
          data-testid='filter-dropdown-multi'
        >
          <FilterDropdownTrigger />
          <FilterDropdownContent>
            <FilterDropdownGroup>
              {longLabels.map(item => (
                <FilterDropdownOption key={item.value} item={item}>
                  {item.label}
                </FilterDropdownOption>
              ))}
            </FilterDropdownGroup>
            <FilterDropdownFooter />
          </FilterDropdownContent>
        </FilterDropdown>
      </div>
    </div>
    {/* DS: LongLabels (from components/FilterDropdown/FilterDropdown.stories.tsx) */}
    <div data-testid='ds' className='w-full'>
      <p className={label}>DS</p>
      <div className='flex gap-8'>
        <DS.FilterDropdown
          label='Region'
          allLabel='All regions'
          collection={DS.createListCollection({ items: longLabels })}
          defaultValue={['us']}
          data-testid='filter-dropdown-single'
        >
          <DS.FilterDropdownTrigger />
          <DS.FilterDropdownContent>
            <DS.FilterDropdownAllOption />
            <DS.FilterDropdownGroup>
              {longLabels.map(item => (
                <DS.FilterDropdownOption key={item.value} item={item}>
                  {item.label}
                </DS.FilterDropdownOption>
              ))}
            </DS.FilterDropdownGroup>
          </DS.FilterDropdownContent>
        </DS.FilterDropdown>
        <DS.FilterDropdown
          label='Deployment region'
          multiple
          collection={DS.createListCollection({ items: longLabels })}
          defaultValue={['eu']}
          data-testid='filter-dropdown-multi'
        >
          <DS.FilterDropdownTrigger />
          <DS.FilterDropdownContent>
            <DS.FilterDropdownGroup>
              {longLabels.map(item => (
                <DS.FilterDropdownOption key={item.value} item={item}>
                  {item.label}
                </DS.FilterDropdownOption>
              ))}
            </DS.FilterDropdownGroup>
            <DS.FilterDropdownFooter />
          </DS.FilterDropdownContent>
        </DS.FilterDropdown>
      </div>
    </div>
  </div>
);

/** The toolbar it is made for: a search, scoped views, then one filter per attribute. */
export const FilterRow: StoryFn<typeof FilterDropdown> = () => {
  const [query, setQuery] = useState('');
  // DS: FilterRow (from components/FilterDropdown/FilterDropdown.stories.tsx)
  const [dsQuery, setDsQuery] = useState('');

  return (
    <div className='flex flex-col items-start gap-32'>
      <div data-testid='lab' className='w-full'>
        <p className={label}>Lab</p>
        <div className='flex flex-wrap items-center gap-8'>
          <div className='w-240'>
            <SearchInput value={query} onChange={setQuery} placeholder='Search rules' />
          </div>
          <SegmentedTabs defaultValue='all'>
            <SegmentedTabsList>
              <SegmentedTabsTrigger value='all'>All</SegmentedTabsTrigger>
              <SegmentedTabsTrigger value='active'>Active</SegmentedTabsTrigger>
              <SegmentedTabsTrigger value='blocked'>Blocked</SegmentedTabsTrigger>
            </SegmentedTabsList>
          </SegmentedTabs>
          <FilterDropdown
            label='Environment'
            allLabel='All environments'
            collection={createListCollection({ items: environments })}
            data-testid='filter-environment'
          >
            <FilterDropdownTrigger data-analytics-id='RULES_ENV_FILTER' />
            <FilterDropdownContent>
              <FilterDropdownAllOption />
              <FilterDropdownGroup>
                {environments.map(item => (
                  <FilterDropdownOption key={item.value} item={item}>
                    {item.label}
                  </FilterDropdownOption>
                ))}
              </FilterDropdownGroup>
            </FilterDropdownContent>
          </FilterDropdown>
          <FilterDropdown
            label='Type'
            multiple
            collection={createListCollection({ items: types })}
            data-testid='filter-type'
          >
            <FilterDropdownTrigger data-analytics-id='RULES_TYPE_FILTER' />
            <FilterDropdownContent>
              <FilterDropdownGroup>
                {types.map(item => (
                  <FilterDropdownOption key={item.value} item={item} hint={item.count}>
                    {item.label}
                  </FilterDropdownOption>
                ))}
              </FilterDropdownGroup>
              <FilterDropdownFooter />
            </FilterDropdownContent>
          </FilterDropdown>
          <FilterDropdown
            label='Scope'
            multiple
            collection={createListCollection({ items: letters })}
            data-testid='filter-scope'
          >
            <FilterDropdownTrigger data-analytics-id='RULES_SCOPE_FILTER' />
            <Menu />
          </FilterDropdown>
        </div>
      </div>
      <div data-testid='ds' className='w-full'>
        <p className={label}>DS</p>
        <div className='flex flex-wrap items-center gap-8'>
          <div className='w-240'>
            <DS.SearchInput value={dsQuery} onChange={setDsQuery} placeholder='Search rules' />
          </div>
          <DS.SegmentedTabs defaultValue='all'>
            <DS.SegmentedTabsList>
              <DS.SegmentedTabsTrigger value='all'>All</DS.SegmentedTabsTrigger>
              <DS.SegmentedTabsTrigger value='active'>Active</DS.SegmentedTabsTrigger>
              <DS.SegmentedTabsTrigger value='blocked'>Blocked</DS.SegmentedTabsTrigger>
            </DS.SegmentedTabsList>
          </DS.SegmentedTabs>
          <DS.FilterDropdown
            label='Environment'
            allLabel='All environments'
            collection={DS.createListCollection({ items: environments })}
            data-testid='filter-environment'
          >
            <DS.FilterDropdownTrigger data-analytics-id='RULES_ENV_FILTER' />
            <DS.FilterDropdownContent>
              <DS.FilterDropdownAllOption />
              <DS.FilterDropdownGroup>
                {environments.map(item => (
                  <DS.FilterDropdownOption key={item.value} item={item}>
                    {item.label}
                  </DS.FilterDropdownOption>
                ))}
              </DS.FilterDropdownGroup>
            </DS.FilterDropdownContent>
          </DS.FilterDropdown>
          <DS.FilterDropdown
            label='Type'
            multiple
            collection={DS.createListCollection({ items: types })}
            data-testid='filter-type'
          >
            <DS.FilterDropdownTrigger data-analytics-id='RULES_TYPE_FILTER' />
            <DS.FilterDropdownContent>
              <DS.FilterDropdownGroup>
                {types.map(item => (
                  <DS.FilterDropdownOption key={item.value} item={item} hint={item.count}>
                    {item.label}
                  </DS.FilterDropdownOption>
                ))}
              </DS.FilterDropdownGroup>
              <DS.FilterDropdownFooter />
            </DS.FilterDropdownContent>
          </DS.FilterDropdown>
          <DS.FilterDropdown
            label='Scope'
            multiple
            collection={DS.createListCollection({ items: letters })}
            data-testid='filter-scope'
          >
            <DS.FilterDropdownTrigger data-analytics-id='RULES_SCOPE_FILTER' />
            <DsMenu />
          </DS.FilterDropdown>
        </div>
      </div>
    </div>
  );
};

/**
 * Controlled with `value` / `onValueChange`. The handler only ever receives your own values —
 * `[]` for unset — never the internal «All» or "Selected" ones.
 */
export const Controlled: StoryFn<typeof FilterDropdown> = () => {
  const [value, setValue] = useState<string[]>(['pre-production']);
  const collection = createListCollection({ items: environments });
  const handleValueChange = (details: FilterDropdownValueChangeDetails) => setValue(details.value);
  const handleReset = () => setValue([]);
  // DS: Controlled (from components/FilterDropdown/FilterDropdown.stories.tsx)
  const [dsValue, setDsValue] = useState<string[]>(['pre-production']);
  const dsCollection = DS.createListCollection({ items: environments });
  const handleDsValueChange = (details: DS.FilterDropdownValueChangeDetails) =>
    setDsValue(details.value);
  const handleDsReset = () => setDsValue([]);

  return (
    <div className='flex flex-col items-start gap-32'>
      <div data-testid='lab' className='w-full'>
        <p className={label}>Lab</p>
        <div className='flex flex-col items-start gap-12'>
          <FilterDropdown
            label='Environment'
            allLabel='All environments'
            collection={collection}
            value={value}
            onValueChange={handleValueChange}
            data-testid='filter-dropdown'
          >
            <FilterDropdownTrigger />
            <FilterDropdownContent>
              <FilterDropdownAllOption />
              <FilterDropdownGroup>
                {environments.map(item => (
                  <FilterDropdownOption key={item.value} item={item}>
                    {item.label}
                  </FilterDropdownOption>
                ))}
              </FilterDropdownGroup>
            </FilterDropdownContent>
          </FilterDropdown>
          <p className='sb-annotation' data-testid='filter-dropdown-value'>
            value: {JSON.stringify(value)}
          </p>
          <Button variant='outline' color='neutral' size='small' onClick={handleReset}>
            Reset
          </Button>
        </div>
      </div>
      <div data-testid='ds' className='w-full'>
        <p className={label}>DS</p>
        <div className='flex flex-col items-start gap-12'>
          <DS.FilterDropdown
            label='Environment'
            allLabel='All environments'
            collection={dsCollection}
            value={dsValue}
            onValueChange={handleDsValueChange}
            data-testid='filter-dropdown'
          >
            <DS.FilterDropdownTrigger />
            <DS.FilterDropdownContent>
              <DS.FilterDropdownAllOption />
              <DS.FilterDropdownGroup>
                {environments.map(item => (
                  <DS.FilterDropdownOption key={item.value} item={item}>
                    {item.label}
                  </DS.FilterDropdownOption>
                ))}
              </DS.FilterDropdownGroup>
            </DS.FilterDropdownContent>
          </DS.FilterDropdown>
          <p className='sb-annotation' data-testid='filter-dropdown-value'>
            value: {JSON.stringify(dsValue)}
          </p>
          <DS.Button variant='outline' color='neutral' size='small' onClick={handleDsReset}>
            Reset
          </DS.Button>
        </div>
      </div>
    </div>
  );
};
