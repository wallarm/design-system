// No DS Listbox exists; options, groups, separators, hints and indicators look like the
// components/Select option parts. Ported from components/Select: the option-level scenarios of
// Select.test.tsx (analytics on options, click resolution, analytics kept after a value change,
// consumer and cascaded test ids on group / group label / list, SelectOptionHint), all four of
// __tests__/SelectSeparator.test.tsx and both of __tests__/SelectWithSearch.test.tsx (filtering
// keeps arrows on the shown options and keeps a hidden selected value). Dropped, since the lab
// Listbox has no trigger, popup, search input or footer (they come with the lab Select, spec step
// 4): SelectButton / SelectInput analytics, sizes and tags, SelectClearTrigger and
// SelectSearchInput analytics and keys, the open → close cycle, SelectPositioner props,
// SelectFooter variants, the trigger's leading element, SelectEmptyState, and the consumer
// `data-slot` override on SelectGroup (the lab's data-slot is the kernel's). No scenario asserts
// Zag internals. Look parity: every Select story's option list is rebuilt twice from one table, as
// a lab Listbox and as real Select option parts inside an Ark Select root (no popup: the options
// render in place), and compared. The lab listbox root and Ark's select root are no counterparts
// (Ark draws the panel on SelectPositioner/SelectContent), so both are ignored; Ark parts pair by
// alias (`select-item` → `listbox-item`, …), and Ark's description, an `item-text` like the label,
// is tagged with the lab's description slot on the reference side.

import type { CSSProperties, ReactElement, ReactNode, Ref } from 'react';
import { Fragment, useState } from 'react';

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import type { ChangeDetails, ListHighlightDetails } from '@wallarm-org/behaviors';
import { checkPattern } from '@wallarm-org/behaviors/testing';

import { AgentGlyph } from '../../../components/AgentGlyph';
import {
  createListCollection,
  Select,
  SelectGroup,
  SelectGroupLabel,
  SelectOption,
  SelectOptionDescription,
  SelectOptionHint,
  SelectOptionIndicator,
  SelectOptionText,
  SelectSeparator,
} from '../../../components/Select';
import * as SelectStories from '../../../components/Select/Select.stories';
import { LayoutGrid, LayoutTemplate, Pen, Search } from '../../../icons';
import { captureAnalyticsClicks } from '../../../testUtils/captureAnalyticsClicks';
import { TestIdProvider } from '../../../utils/testId';
import { ofType, query } from '../../testing/dom';
import { stubFindInPage, textNodes } from '../../testing/findInPage';
import { labStory } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import { scrollTo, stubScrollers } from '../../testing/stubScrollers';
import type { Equals } from '../../testing/typeEquals';
import {
  Listbox,
  ListboxDescription,
  type ListboxDescriptionProps,
  ListboxGroup,
  ListboxGroupLabel,
  type ListboxGroupLabelProps,
  type ListboxGroupProps,
  type ListboxHighlightDetails,
  ListboxHint,
  type ListboxHintProps,
  ListboxIndicator,
  type ListboxIndicatorProps,
  ListboxItem,
  type ListboxItemData,
  type ListboxItemProps,
  ListboxLabel,
  type ListboxLabelProps,
  type ListboxProps,
  ListboxSeparator,
  type ListboxSeparatorProps,
  type ListboxValueChangeDetails,
  type ListboxValueChangeReason,
} from './index';
import * as ListboxStories from './Listbox.stories';

const frameworks = [
  { value: 'react', label: 'React' },
  { value: 'vue', label: 'Vue' },
  { value: 'angular', label: 'Angular' },
];

// The Select.test fixture's options, as a page listbox.
const renderListbox = (extra: { multiple?: boolean } = {}) =>
  render(
    <Listbox data-testid='list' aria-label='Framework' multiple={extra.multiple}>
      {frameworks.map(item => (
        <ListboxItem
          key={item.value}
          value={item.value}
          data-testid={`option-${item.value}`}
          data-analytics-id={`FRAMEWORK_${item.value.toUpperCase()}`}
        >
          <ListboxLabel>{item.label}</ListboxLabel>
        </ListboxItem>
      ))}
    </Listbox>,
  );

describe('Attribute pass-through (Select.test)', () => {
  it('forwards data-analytics-id to each ListboxItem (was SelectOption)', () => {
    renderListbox();
    expect(screen.getByTestId('option-react')).toHaveAttribute(
      'data-analytics-id',
      'FRAMEWORK_REACT',
    );
    expect(screen.getByTestId('option-vue')).toHaveAttribute('data-analytics-id', 'FRAMEWORK_VUE');
    expect(screen.getByTestId('option-vue')).toHaveAttribute('role', 'option');
  });

  it('forwards data-analytics-props verbatim on the option', () => {
    const payload = JSON.stringify({ feature: 'framework', pick: 'react' });
    render(
      <Listbox aria-label='Framework'>
        <ListboxItem value='react' data-analytics-id='PICK' data-analytics-props={payload}>
          React
        </ListboxItem>
      </Listbox>,
    );
    expect(screen.getByRole('option')).toHaveAttribute('data-analytics-props', payload);
  });

  it('resolves clicks on an option to its analytics-id, never to the listbox', async () => {
    const captured = captureAnalyticsClicks();
    renderListbox();
    await userEvent.click(screen.getByText('React'));
    expect(captured).toHaveBeenCalledWith('FRAMEWORK_REACT');
    expect(screen.getByTestId('list')).not.toHaveAttribute('data-analytics-id');
  });

  it('keeps analytics-id on an option after a value change', async () => {
    renderListbox({ multiple: true });
    await userEvent.click(screen.getByTestId('option-react'));
    expect(screen.getByTestId('option-react')).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByTestId('option-react')).toHaveAttribute(
      'data-analytics-id',
      'FRAMEWORK_REACT',
    );
  });
});

describe('Consumer data-testid on Listbox parts (Select.test)', () => {
  it('accepts a consumer data-testid on the list, group and group label', () => {
    render(
      <Listbox data-testid='my-list' aria-label='Frameworks'>
        <ListboxGroup data-testid='my-group'>
          <ListboxGroupLabel data-testid='my-label'>Frameworks</ListboxGroupLabel>
          <ListboxItem value='react'>
            <ListboxLabel>React</ListboxLabel>
          </ListboxItem>
        </ListboxGroup>
      </Listbox>,
    );
    expect(screen.getByTestId('my-list')).toHaveAttribute('role', 'listbox');
    expect(screen.getByTestId('my-group')).toHaveAttribute('data-slot', 'listbox-group');
    expect(screen.getByTestId('my-label')).toHaveTextContent('Frameworks');
    expect(screen.getByRole('group', { name: 'Frameworks' })).toBe(screen.getByTestId('my-group'));
  });

  it('falls back to the cascaded ids without a consumer data-testid', () => {
    render(
      <Listbox data-testid='select' aria-label='Frameworks'>
        <ListboxGroup>
          <ListboxGroupLabel>Frameworks</ListboxGroupLabel>
          <ListboxItem value='react'>
            <ListboxLabel>React</ListboxLabel>
            <ListboxDescription>A library</ListboxDescription>
            <ListboxHint>12</ListboxHint>
            <ListboxIndicator />
          </ListboxItem>
        </ListboxGroup>
        <ListboxSeparator />
      </Listbox>,
    );
    for (const suffix of [
      'group',
      'group-label',
      'option',
      'option-text',
      'option-description',
      'option-hint',
      'option-indicator',
      'separator',
    ]) {
      expect(screen.getByTestId(`select--${suffix}`)).toBeInTheDocument();
    }
  });
});

describe('ListboxHint (SelectOptionHint, Select.test)', () => {
  it('renders right-side text and keeps the option row on one line', () => {
    render(
      <Listbox aria-label='Framework'>
        <ListboxItem value='react' data-testid='option'>
          <ListboxLabel>React</ListboxLabel>
          <ListboxHint data-testid='hint'>12</ListboxHint>
        </ListboxItem>
      </Listbox>,
    );
    expect(screen.getByTestId('hint')).toHaveTextContent('12');
    expect(screen.getByTestId('hint')).toHaveAttribute('data-slot', 'listbox-item-hint');
    expect(screen.getByTestId('option').className).toContain(
      'has-[>[data-slot=listbox-item-hint]]:flex-nowrap',
    );
  });
});

describe('ListboxSeparator (SelectSeparator.test)', () => {
  it('renders a decorative horizontal rule without a listbox around it', () => {
    const { container } = render(<ListboxSeparator />);
    const separator = container.querySelector('hr');
    expect(separator).toHaveAttribute('data-slot', 'listbox-separator');
    // A listbox owns only options and groups, so the rule is no separator to assistive tech.
    expect(separator).toHaveAttribute('role', 'none');
    expect(screen.queryByRole('separator')).toBeNull();
  });

  it('omits data-testid when no TestIdProvider is present', () => {
    const { container } = render(<ListboxSeparator />);
    expect(container.querySelector('hr')).not.toHaveAttribute('data-testid');
  });

  it('derives a cascaded data-testid from the provider', () => {
    render(
      <TestIdProvider value='my-select'>
        <ListboxSeparator />
      </TestIdProvider>,
    );
    expect(screen.getByTestId('my-select--separator').tagName).toBe('HR');
  });

  it('merges className and forwards extra props', () => {
    const { container } = render(<ListboxSeparator className='mt-0' id='sep-1' />);
    const separator = container.querySelector('hr');
    expect(separator).toHaveClass('mt-0', 'h-px');
    expect(separator).toHaveAttribute('id', 'sep-1');
  });
});

// The WithSearch story's list (Select.stories), filtered by a search field as useSelectSearch does.
const searchable = [
  { label: 'React', value: 'react' },
  { label: 'Vue', value: 'vue' },
  { label: 'Java', value: 'java' },
  { label: 'JavaScript', value: 'javascript' },
  { label: 'SQL', value: 'sql' },
];
function SearchFixture({ onValueChange }: { onValueChange?: (value: string | null) => void }) {
  const [query, setQuery] = useState('');
  const [value, setValue] = useState<string | null>(null);
  const shown = searchable.filter(item => item.label.toLowerCase().includes(query.toLowerCase()));
  const change = (next: string | null) => {
    setValue(next);
    onValueChange?.(next);
  };
  return (
    <>
      <input aria-label='Search' value={query} onChange={event => setQuery(event.target.value)} />
      <output data-testid='value'>{value ?? 'none'}</output>
      <Listbox data-testid='list' aria-label='Skills' value={value} onValueChange={change}>
        {shown.map(item => (
          <ListboxItem key={item.value} value={item.value}>
            <ListboxLabel>{item.label}</ListboxLabel>
          </ListboxItem>
        ))}
      </Listbox>
    </>
  );
}

describe('Filtering (SelectWithSearch.test)', () => {
  it('arrows stay on the options the search left visible', async () => {
    const user = userEvent.setup();
    render(<SearchFixture />);
    await user.type(screen.getByRole('textbox', { name: 'Search' }), 'java');
    expect(screen.getAllByTestId('list--option')).toHaveLength(2);
    await user.tab();
    expect(screen.getByRole('option', { name: 'Java' })).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('option', { name: 'JavaScript' })).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('option', { name: 'JavaScript' })).toHaveFocus();
  });

  it('keeps a selected value while the search hides its option', async () => {
    const onValueChange = rs.fn();
    const user = userEvent.setup();
    render(<SearchFixture onValueChange={onValueChange} />);
    await user.click(screen.getByText('React'));
    await user.type(screen.getByRole('textbox', { name: 'Search' }), 'java');
    expect(screen.getAllByTestId('list--option')).toHaveLength(2);
    expect(screen.getByTestId('value')).toHaveTextContent('react');
    await user.clear(screen.getByRole('textbox', { name: 'Search' }));
    expect(screen.getByRole('option', { name: 'React' })).toHaveAttribute('aria-selected', 'true');
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });
});

describe('Props', () => {
  it('pins the public props of every part, with no third-party type', () => {
    type Single = Extract<ListboxProps, { multiple?: false }>;
    type Multiple = Extract<ListboxProps, { multiple: true }>;
    type Pins = [
      Equals<Single['value'], string | null | undefined>,
      Equals<Single['defaultValue'], string | null | undefined>,
      Equals<
        Single['onValueChange'],
        ((value: string | null, details: ListboxValueChangeDetails) => void) | undefined
      >,
      Equals<Single['deselectable'], boolean | undefined>,
      Equals<Multiple['value'], string[] | undefined>,
      Equals<Multiple['defaultValue'], string[] | undefined>,
      Equals<
        Multiple['onValueChange'],
        ((value: string[], details: ListboxValueChangeDetails) => void) | undefined
      >,
      Equals<Multiple['deselectable'], undefined>,
      Equals<ListboxValueChangeDetails['reason'], 'item-press' | 'list-navigation' | 'imperative'>,
      Equals<ListboxProps['disabled'], boolean | undefined>,
      Equals<ListboxProps['orientation'], 'horizontal' | 'vertical' | undefined>,
      Equals<ListboxProps['loop'], boolean | undefined>,
      Equals<ListboxProps['asChild'], boolean | undefined>,
      Equals<ListboxProps['ref'], Ref<HTMLDivElement> | undefined>,
      Equals<ListboxProps['className'], string | undefined>,
      Equals<ListboxProps['style'], CSSProperties | undefined>,
      Equals<ListboxProps['data-testid'], string | undefined>,
      Equals<'onChange' | 'collection' extends keyof ListboxProps ? true : false, false>,
      Equals<ListboxItemProps['value'], string>,
      Equals<ListboxItemProps['disabled'], boolean | undefined>,
      Equals<ListboxItemProps['variant'], 'default' | 'brand' | 'destructive' | undefined>,
      Equals<ListboxItemProps['asChild'], boolean | undefined>,
      Equals<ListboxItemProps['ref'], Ref<HTMLDivElement> | undefined>,
      Equals<ListboxItemProps['className'], string | undefined>,
      Equals<ListboxItemProps['style'], CSSProperties | undefined>,
      Equals<ListboxItemProps['children'], ReactNode>,
      Equals<ListboxItemProps['data-testid'], string | undefined>,
      Equals<'item' extends keyof ListboxItemProps ? true : false, false>,
      Equals<ListboxLabelProps['ref'], Ref<HTMLSpanElement> | undefined>,
      Equals<ListboxLabelProps['asChild'], boolean | undefined>,
      Equals<ListboxDescriptionProps['ref'], Ref<HTMLSpanElement> | undefined>,
      Equals<ListboxDescriptionProps['asChild'], boolean | undefined>,
      Equals<ListboxHintProps['ref'], Ref<HTMLSpanElement> | undefined>,
      Equals<ListboxHintProps['asChild'], boolean | undefined>,
      Equals<ListboxIndicatorProps['ref'], Ref<HTMLDivElement> | undefined>,
      Equals<ListboxIndicatorProps['asChild'], boolean | undefined>,
      Equals<ListboxGroupProps['ref'], Ref<HTMLDivElement> | undefined>,
      Equals<ListboxGroupProps['asChild'], boolean | undefined>,
      Equals<ListboxGroupLabelProps['ref'], Ref<HTMLDivElement> | undefined>,
      Equals<ListboxGroupLabelProps['asChild'], boolean | undefined>,
      Equals<ListboxSeparatorProps['ref'], Ref<HTMLHRElement> | undefined>,
      Equals<ListboxSeparatorProps['asChild'], boolean | undefined>,
      Equals<ListboxSeparatorProps['data-testid'], string | undefined>,
      Equals<ListboxProps['items'], ListboxItemData[] | undefined>,
      Equals<
        ListboxProps['onHighlight'],
        ((value: string, details: { index: number; event?: Event }) => void) | undefined
      >,
      Equals<ListboxItemProps['index'], number | undefined>,
      Equals<ListboxItemData['description'], string | undefined>,
    ];
    const pins: Pins = [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
    ];
    expect(pins.every(Boolean)).toBe(true);
  });
});

// The Select stories' options (components/Select/Select.stories.tsx).
interface Skill {
  label: string;
  value: string;
  category: string;
  icon?: typeof LayoutGrid;
  description?: string;
  leading?: ReactNode;
}
const SKILLS: Skill[] = [
  { label: 'React', value: 'react', icon: LayoutGrid, category: 'Frontend' },
  { label: 'Vue', value: 'vue', icon: LayoutTemplate, category: 'Frontend' },
  { label: 'Angular', value: 'angular', icon: Search, category: 'Frontend' },
  { label: 'Node.js', value: 'nodejs', icon: Pen, category: 'Backend' },
  { label: 'Python', value: 'python', icon: LayoutGrid, category: 'Backend' },
  { label: 'Java', value: 'java', icon: LayoutGrid, category: 'Backend' },
  {
    label: 'TypeScript',
    value: 'typescript',
    icon: LayoutGrid,
    category: 'Language',
    description: 'Language',
  },
  {
    label: 'JavaScript',
    value: 'javascript',
    icon: LayoutGrid,
    category: 'Language',
    description: 'Language',
  },
  { label: 'SQL', value: 'sql', icon: LayoutGrid, category: 'Database' },
  { label: 'MongoDB', value: 'mongodb', icon: LayoutGrid, category: 'Database' },
];
const AGENTS: Skill[] = (['radar', 'sift', 'tune', 'trim', 'lens', 'bard'] as const).map(agent => ({
  label: agent[0]?.toUpperCase() + agent.slice(1),
  value: agent,
  category: '',
  leading: <AgentGlyph agent={agent} size={20} />,
}));
const SEVEN = ['react', 'vue', 'angular', 'nodejs', 'python', 'java', 'typescript'];

// One Select's option list in a story.
interface LookCase {
  agents?: boolean;
  icons?: boolean;
  grouped?: boolean;
  descriptions?: boolean;
  hints?: boolean;
  /** Options with only their text: no selected mark. */
  bare?: boolean;
  separatorAfter?: number;
  multiple?: boolean;
  value?: string[];
  disabled?: boolean;
  off?: string[];
  /** The WithSearch story's search, as useSelectSearch filters. */
  query?: string;
  variant?: 'default' | 'brand' | 'destructive';
}

// Each Select story's lists at their default args; several selects with the same options are one case.
const LOOKS: Record<string, LookCase[]> = {
  Basic: [{ off: ['angular'] }],
  // Two selects of plain options, one menu following the trigger and one at the 240px floor.
  MenuWidth: [{ bare: true }],
  Sizes: [{}],
  DifferentButtons: [{}, { disabled: true }],
  Multiple: [
    { multiple: true, value: SEVEN },
    { multiple: true, value: SEVEN, disabled: true },
  ],
  MultipleWithIcons: [
    { icons: true, multiple: true, value: SEVEN },
    { icons: true, multiple: true, value: SEVEN, disabled: true },
  ],
  // Its first group label also holds a SelectClearTrigger, which the lab has no part for (step 4).
  Grouped: [{ grouped: true }],
  Disabled: [{ disabled: true }],
  Loading: [{}],
  WithSelectInput: [{}, { disabled: true }],
  WithSeparator: [{ separatorAfter: 3 }],
  WithIcons: [{ icons: true }],
  WithAgents: [{ agents: true, value: ['radar'] }],
  WithFooter: [{ grouped: true, descriptions: true }],
  WithSearch: [
    { grouped: true, descriptions: true },
    { grouped: true, descriptions: true, query: 'java' },
  ],
  WithFormField: [
    {},
    { value: ['react'] },
    { multiple: true, value: ['react', 'vue'] },
    { multiple: true, value: ['react', 'vue', 'angular'] },
  ],
  WithTags: [{ multiple: true, value: SEVEN }],
};
// Option looks no story shows: a hint (Select.test), the brand and destructive variants, selected.
const EXTRA: Record<string, LookCase[]> = {
  Hints: [{ hints: true, value: ['vue'] }],
  Variants: [
    { variant: 'brand', value: ['react'] },
    { variant: 'destructive', multiple: true, value: ['react'], off: ['vue'] },
  ],
};

const itemsOf = (look: LookCase) =>
  (look.agents ? AGENTS : SKILLS).filter(item =>
    item.label.toLowerCase().includes((look.query ?? '').toLowerCase()),
  );
// The options in groups (one unnamed group when not grouped), in list order.
const sectionsOf = (look: LookCase): [string, Skill[]][] => {
  const items = itemsOf(look);
  if (!look.grouped) return [['', items]];
  const order = [...new Set(items.map(item => item.category))];
  return order.map(category => [category, items.filter(item => item.category === category)]);
};
const leadOf = (item: Skill, look: LookCase) => {
  const Icon = item.icon;
  if (item.leading) return item.leading;
  return look.icons && Icon ? <Icon /> : null;
};

const labTree = (look: LookCase) => {
  const off = look.off ?? [];
  const options = (items: Skill[], start: number) =>
    items.map((item, i) => (
      <Fragment key={item.value}>
        <ListboxItem value={item.value} disabled={off.includes(item.value)} variant={look.variant}>
          {leadOf(item, look)}
          <ListboxLabel>{item.label}</ListboxLabel>
          {look.descriptions && item.description && (
            <ListboxDescription>{item.description}</ListboxDescription>
          )}
          {look.hints && <ListboxHint>12</ListboxHint>}
          {!look.bare && <ListboxIndicator />}
        </ListboxItem>
        {start + i === look.separatorAfter && <ListboxSeparator />}
      </Fragment>
    ));
  const sections = sectionsOf(look);
  const value = look.value ?? [];
  const common = { 'aria-label': 'Skills', disabled: look.disabled, 'data-testid': 'list' };
  const body = look.grouped
    ? sections.map(([category, items]) => (
        <ListboxGroup key={category}>
          <ListboxGroupLabel>{category}</ListboxGroupLabel>
          {options(items, 0)}
        </ListboxGroup>
      ))
    : options(sections[0]?.[1] ?? [], 0);
  return look.multiple ? (
    <Listbox {...common} multiple defaultValue={value}>
      {body}
    </Listbox>
  ) : (
    <Listbox {...common} defaultValue={value[0] ?? null}>
      {body}
    </Listbox>
  );
};

const selectTree = (look: LookCase) => {
  const off = look.off ?? [];
  const collection = createListCollection({
    items: itemsOf(look),
    isItemDisabled: item => off.includes(item.value),
  });
  const options = (items: Skill[]) =>
    items.map((item, i) => (
      <Fragment key={item.value}>
        <SelectOption item={item} variant={look.variant}>
          {leadOf(item, look)}
          <SelectOptionText>{item.label}</SelectOptionText>
          {look.descriptions && item.description && (
            <SelectOptionDescription data-slot='listbox-item-description'>
              {item.description}
            </SelectOptionDescription>
          )}
          {look.hints && <SelectOptionHint>12</SelectOptionHint>}
          {!look.bare && <SelectOptionIndicator />}
        </SelectOption>
        {i === look.separatorAfter && <SelectSeparator />}
      </Fragment>
    ));
  const sections = sectionsOf(look);
  return (
    <Select
      collection={collection}
      multiple={look.multiple}
      disabled={look.disabled}
      defaultValue={look.value}
      data-testid='list'
    >
      {look.grouped
        ? sections.map(([category, items]) => (
            <SelectGroup key={category}>
              <SelectGroupLabel>{category}</SelectGroupLabel>
              {options(items)}
            </SelectGroup>
          ))
        : options(sections[0]?.[1] ?? [])}
    </Select>
  );
};

const PARITY = {
  // The lab's listbox and Ark's select root aren't counterparts (Ark draws the panel elsewhere).
  ignoreSlots: ['listbox', 'select'],
  aliases: {
    'select-item': 'listbox-item',
    'select-item-text': 'listbox-item-text',
    'select-item-indicator': 'listbox-item-indicator',
    'select-item-group': 'listbox-group',
    'select-item-group-label': 'listbox-group-label',
    'select-option-hint': 'listbox-item-hint',
    'select-separator': 'listbox-separator',
  },
  classAliases: {
    // The same selector on the renamed hint slot.
    'has-[>[data-slot=select-option-hint]]:flex-nowrap':
      'has-[>[data-slot=listbox-item-hint]]:flex-nowrap',
    // Ark highlights an option it doesn't focus; the lab focuses it, drawn by the recipe's focus:.
    'data-highlighted:bg-states-primary-hover': '',
  },
};

// lookParity sees slotted elements only; an option's icons, indicator wrapper and Checkmark have none.
const inner = (tree: ReactElement) => {
  const { container, unmount } = render(tree);
  const looks = [...container.querySelectorAll('[role="option"]')].map(option =>
    [...option.querySelectorAll('*')]
      .map(el =>
        [
          el.tagName,
          [...el.classList].sort().join(' '),
          el.hasAttribute('hidden') ? 'hidden' : '',
          // A part's state is lookParity's; this reads the state of the unslotted (Checkmark).
          el.hasAttribute('data-slot') || el.hasAttribute('data-part')
            ? ''
            : (el.getAttribute('data-state') ?? ''),
        ].join(' '),
      )
      .join(' | '),
  );
  unmount();
  return looks;
};

describe('Look parity with components/Select options', () => {
  it('has a look case for every Select story', () => {
    const stories = Object.keys(SelectStories).filter(name => name !== 'default');
    expect(Object.keys(LOOKS).sort()).toEqual(stories.sort());
  });

  for (const [name, cases] of Object.entries({ ...LOOKS, ...EXTRA })) {
    cases.forEach((look, index) => {
      it(`${name} #${index}: every option part has the Select classes and state attributes`, async () => {
        expect(await lookParity(labTree(look), selectTree(look), PARITY)).toBe('');
      });
      it(`${name} #${index}: every element inside each option has the Select classes`, () => {
        const lab = inner(labTree(look));
        expect(lab.length).toBeGreaterThan(0);
        expect(lab).toEqual(inner(selectTree(look)));
      });
    });
  }

  it('a selected option draws differently from an unselected one (the comparison sees state)', async () => {
    expect(await lookParity(labTree({}), selectTree({ value: ['react'] }), PARITY)).toMatch(
      /listbox-item\[list--option#0\]:/,
    );
  });

  it('a missing description is reported (the comparison sees every part)', async () => {
    expect(
      await lookParity(
        labTree({ grouped: true }),
        selectTree({ grouped: true, descriptions: true }),
        PARITY,
      ),
    ).toMatch(/listbox-item-description.*missing in lab/);
  });
});

const option = (name: string) => screen.getByRole('option', { name });
const selected = () =>
  screen
    .getAllByRole('option')
    .filter(el => el.getAttribute('aria-selected') === 'true')
    .map(el => el.textContent);

function Controlled() {
  const [value, setValue] = useState<string | null>('vue');
  return (
    <>
      <output data-testid='value'>{value ?? 'none'}</output>
      <Listbox aria-label='Framework' value={value} onValueChange={setValue}>
        {frameworks.map(item => (
          <ListboxItem key={item.value} value={item.value}>
            {item.label}
          </ListboxItem>
        ))}
      </Listbox>
    </>
  );
}

describe('Behavior', () => {
  for (const [name, cases] of Object.entries({ ...LOOKS, ...EXTRA })) {
    it(`${name}: every list passes checkPattern listbox`, async () => {
      for (const look of cases) {
        const { unmount } = render(labTree(look));
        await checkPattern(screen.getByTestId('list'), 'listbox', { act });
        unmount();
      }
    });
  }

  it('single: a click selects; onValueChange={setState} works', async () => {
    render(<Controlled />);
    expect(selected()).toEqual(['Vue']);
    await userEvent.click(option('React'));
    expect(selected()).toEqual(['React']);
    expect(screen.getByTestId('value')).toHaveTextContent('react');
  });

  it('single: every check stays mounted, faded out on the unselected options', () => {
    render(labTree({ value: ['vue'] }));
    const [react, vue] = screen.getAllByTestId('list--option-indicator');
    expect(vue?.firstElementChild).toHaveAttribute('data-state', 'checked');
    expect(react?.firstElementChild).toHaveAttribute('data-state', 'unchecked');
    expect(react?.firstElementChild).not.toHaveAttribute('hidden');
  });

  it('multiple: clicks toggle a Checkmark per option; Shift+click selects a range; cancel() vetoes', async () => {
    const onValueChange = rs.fn();
    render(
      <Listbox aria-label='Framework' multiple onValueChange={onValueChange}>
        {frameworks.map(item => (
          <ListboxItem key={item.value} value={item.value}>
            <ListboxLabel>{item.label}</ListboxLabel>
            <ListboxIndicator data-testid={`indicator-${item.value}`} />
          </ListboxItem>
        ))}
      </Listbox>,
    );
    await userEvent.click(option('React'));
    expect(selected()).toEqual(['React']);
    expect(onValueChange).toHaveBeenLastCalledWith(
      ['react'],
      expect.objectContaining({ reason: 'item-press' }),
    );
    // The test id sits on the placing wrapper (as SelectOptionIndicator); the mark is inside.
    const mark = screen.getByTestId('indicator-vue').firstElementChild;
    expect(mark).not.toHaveAttribute('hidden');
    expect(mark).toHaveAttribute('data-state', 'unchecked');
    const user = userEvent.setup();
    await user.keyboard('{Shift>}');
    await user.click(option('Angular'));
    await user.keyboard('{/Shift}');
    expect(selected()).toEqual(['React', 'Vue', 'Angular']);
    onValueChange.mockImplementation((_value, details: ListboxValueChangeDetails) =>
      details.cancel(),
    );
    await userEvent.click(option('Vue'));
    expect(selected()).toEqual(['React', 'Vue', 'Angular']);
  });

  it('one tab stop on the selected option; arrows move focus without selecting; typeahead', async () => {
    const onValueChange = rs.fn();
    render(
      <Listbox aria-label='Skills' defaultValue='vue' onValueChange={onValueChange}>
        {SKILLS.map(item => (
          <ListboxItem key={item.value} value={item.value}>
            <ListboxLabel>{item.label}</ListboxLabel>
          </ListboxItem>
        ))}
      </Listbox>,
    );
    await userEvent.tab();
    expect(option('Vue')).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(option('Angular')).toHaveFocus();
    await userEvent.keyboard('{End}');
    expect(option('MongoDB')).toHaveFocus();
    await userEvent.keyboard('p');
    expect(option('Python')).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.keyboard(' ');
    expect(onValueChange).toHaveBeenCalledWith('python', expect.anything());
  });

  it('nothing selected: the first enabled option is the tab stop; a value naming no option is kept', async () => {
    const onValueChange = rs.fn();
    render(
      <Listbox aria-label='Framework' value='gone' onValueChange={onValueChange}>
        <ListboxItem value='react' disabled>
          React
        </ListboxItem>
        <ListboxItem value='vue'>Vue</ListboxItem>
      </Listbox>,
    );
    expect(selected()).toEqual([]);
    await userEvent.tab();
    expect(option('Vue')).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('every option disabled (or the listbox): no tab stop, nothing selects, no error', async () => {
    const onValueChange = rs.fn();
    const { rerender } = render(
      <>
        <Listbox aria-label='Framework' onValueChange={onValueChange}>
          <ListboxItem value='react' disabled>
            React
          </ListboxItem>
          <ListboxItem value='vue' disabled>
            Vue
          </ListboxItem>
        </Listbox>
        <button type='button'>After</button>
      </>,
    );
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
    rerender(
      <>
        <Listbox aria-label='Framework' disabled onValueChange={onValueChange}>
          <ListboxItem value='react'>React</ListboxItem>
        </Listbox>
        <button type='button'>After</button>
      </>,
    );
    expect(screen.getByRole('listbox')).toHaveAttribute('aria-disabled', 'true');
    expect(option('React')).toHaveAttribute('aria-disabled', 'true');
    expect(option('React')).toHaveAttribute('data-disabled', '');
    await userEvent.click(option('React'));
    await userEvent.keyboard('{ArrowDown} ');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('focus on an option draws the recipe hover look, without data-highlighted', async () => {
    render(labTree({}));
    await userEvent.tab();
    const focused = document.activeElement;
    expect(focused).toHaveAttribute('role', 'option');
    expect(focused?.className).toContain('not-data-disabled:focus:bg-states-primary-hover');
    expect(focused).not.toHaveAttribute('data-highlighted');
  });

  it('horizontal orientation marks the listbox and moves on Left/Right', async () => {
    render(
      <Listbox aria-label='Size' orientation='horizontal' data-testid='list'>
        <ListboxItem value='s'>S</ListboxItem>
        <ListboxItem value='m'>M</ListboxItem>
      </Listbox>,
    );
    expect(screen.getByTestId('list')).toHaveAttribute('aria-orientation', 'horizontal');
    expect(screen.getByTestId('list').className).toContain('flex-row');
    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}');
    expect(option('M')).toHaveFocus();
  });
});

describe('Test ids, refs and props', () => {
  it('cascades test ids as Select did; an own test id wins', () => {
    render(
      <Listbox aria-label='Framework' data-testid='list'>
        <ListboxItem value='react'>
          <ListboxLabel>React</ListboxLabel>
        </ListboxItem>
        <ListboxItem value='vue' data-testid='own'>
          <ListboxLabel data-testid='own-text'>Vue</ListboxLabel>
          <ListboxHint data-testid='own-hint'>3</ListboxHint>
        </ListboxItem>
      </Listbox>,
    );
    expect(screen.getByTestId('list--option')).toBe(option('React'));
    expect(screen.getByTestId('list--option-text')).toHaveTextContent('React');
    expect(screen.getByTestId('own')).toHaveAttribute('role', 'option');
    expect(screen.getByTestId('own-text')).toHaveTextContent('Vue');
    expect(screen.getByTestId('own-hint')).toHaveTextContent('3');
  });

  it('renders no derived test id when the listbox has none', () => {
    const { container } = render(
      <Listbox aria-label='Framework'>
        <ListboxItem value='react'>
          <ListboxLabel>React</ListboxLabel>
          <ListboxIndicator />
        </ListboxItem>
        <ListboxSeparator />
      </Listbox>,
    );
    expect(container.querySelectorAll('[data-testid]')).toHaveLength(0);
  });

  it('ref lands on the listbox div and the option; className and style pass through', () => {
    const listRef = rs.fn();
    const itemRef = rs.fn();
    const labelRef = rs.fn();
    render(
      <Listbox aria-label='Framework' ref={listRef} className='mt-4' style={{ width: 10 }}>
        <ListboxItem value='react' ref={itemRef} className='mb-4' style={{ height: 10 }}>
          <ListboxLabel ref={labelRef} className='font-bold'>
            React
          </ListboxLabel>
        </ListboxItem>
      </Listbox>,
    );
    expect(listRef).toHaveBeenCalledWith(screen.getByRole('listbox'));
    expect(itemRef).toHaveBeenCalledWith(option('React'));
    expect(labelRef).toHaveBeenCalledWith(screen.getByText('React'));
    expect(screen.getByRole('listbox')).toHaveClass('mt-4');
    expect(screen.getByRole('listbox')).toHaveStyle({ width: '10px' });
    expect(option('React')).toHaveClass('mb-4');
    expect(option('React')).toHaveStyle({ height: '10px' });
    expect(screen.getByText('React')).toHaveClass('font-bold');
  });

  it('an item part outside a ListboxItem throws a clear error', () => {
    const spy = rs.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() =>
      render(
        <Listbox aria-label='Framework'>
          <ListboxLabel>Stray</ListboxLabel>
        </Listbox>,
      ),
    ).toThrow('must be used inside a ListboxItem');
    spy.mockRestore();
  });

  it('asChild on the listbox, an option, the label and the separator', async () => {
    render(
      <Listbox aria-label='Framework' asChild>
        <ul>
          <ListboxItem value='react' asChild>
            <li>
              <ListboxLabel asChild>
                <strong>React</strong>
              </ListboxLabel>
            </li>
          </ListboxItem>
          <ListboxSeparator asChild data-testid='sep'>
            <li />
          </ListboxSeparator>
        </ul>
      </Listbox>,
    );
    expect(screen.getByRole('listbox').tagName).toBe('UL');
    expect(option('React').tagName).toBe('LI');
    expect(screen.getByText('React').tagName).toBe('STRONG');
    expect(screen.getByTestId('sep').tagName).toBe('LI');
    await userEvent.click(option('React'));
    expect(option('React')).toHaveAttribute('aria-selected', 'true');
  });

  it('renders no data-part or data-scope', () => {
    const { container } = render(labTree({ grouped: true, descriptions: true, multiple: true }));
    expect(container.querySelectorAll('[data-part], [data-scope]')).toHaveLength(0);
  });
});

// 100 options as data; only the first ten render, as in a window.
const HUNDRED: ListboxItemData[] = Array.from({ length: 100 }, (_, i) => ({
  value: `item-${i}`,
  label: `Item ${i}`,
}));
const firstTen = ({ items }: { items: ListboxItemData[] }) =>
  items.slice(0, 10).map((item, index) => (
    <ListboxItem key={item.value} value={item.value} index={index}>
      <ListboxLabel>{item.label}</ListboxLabel>
    </ListboxItem>
  ));

describe('The virtual list API (UI SDK composition)', () => {
  it('lab Listbox with items: Ctrl+A selects every item', async () => {
    const onValueChange = rs.fn();
    render(
      <Listbox aria-label='Many' multiple items={HUNDRED} onValueChange={onValueChange}>
        {firstTen}
      </Listbox>,
    );
    act(() => option('Item 0').focus());
    await userEvent.keyboard('{Control>}a{/Control}');
    expect(onValueChange).toHaveBeenLastCalledWith(
      HUNDRED.map(item => item.value),
      expect.objectContaining({ reason: 'list-navigation' }),
    );
  });

  it('the render function gets the items', () => {
    const renderRows = rs.fn(firstTen);
    render(
      <Listbox aria-label='Many' items={HUNDRED}>
        {renderRows}
      </Listbox>,
    );
    expect(renderRows).toHaveBeenLastCalledWith({ items: HUNDRED });
    expect(screen.getAllByRole('option')).toHaveLength(10);
    expect(option('Item 3')).toHaveAttribute('aria-posinset', '4');
    expect(option('Item 3')).toHaveAttribute('aria-setsize', '100');
  });

  it('items without children render the default rows, with the test id cascade', () => {
    const data: ListboxItemData[] = [
      { value: 'react', label: 'React', description: 'A UI library' },
      { value: 'vue', label: 'Vue', disabled: true },
      { value: 'svelte' },
    ];
    render(<Listbox aria-label='Framework' data-testid='list' items={data} defaultValue='react' />);
    const rows = screen.getAllByTestId('list--option');
    expect(rows.map(row => row.getAttribute('aria-posinset'))).toEqual(['1', '2', '3']);
    expect(rows[0]).toHaveTextContent('ReactA UI library');
    expect(rows[1]).toHaveAttribute('aria-disabled', 'true');
    expect(rows[2]).toHaveTextContent('svelte');
    expect(screen.getAllByTestId('list--option-indicator')).toHaveLength(3);
  });

  it('onHighlight reports a keyboard move with its index', async () => {
    const onHighlight = rs.fn();
    render(
      <Listbox aria-label='Many' items={HUNDRED} onHighlight={onHighlight}>
        {firstTen}
      </Listbox>,
    );
    act(() => option('Item 0').focus());
    await userEvent.keyboard('{End}');
    expect(onHighlight).toHaveBeenLastCalledWith('item-99', expect.objectContaining({ index: 99 }));
  });
});

const THOUSAND: ListboxItemData[] = Array.from({ length: 1000 }, (_, i) => ({
  value: `item-${i}`,
  label: `Item ${i}`,
}));

describe('The virtual prop (turnkey window)', () => {
  let restore: () => void;
  beforeEach(() => {
    restore = stubScrollers();
  });
  afterEach(() => restore());

  it('Listbox virtual: End focuses the last item once it renders', async () => {
    render(<Listbox aria-label='Many' data-testid='list' items={THOUSAND} virtual />);
    expect(screen.getAllByRole('option').length).toBeLessThan(30);
    // The root is a column flex scroller: a shrinkable sizer would squash to its height.
    expect(screen.getByTestId('list').firstElementChild).toHaveClass('shrink-0');
    expect(option('Item 0')).toHaveAttribute('data-testid', 'list--option');
    act(() => option('Item 0').focus());
    await userEvent.keyboard('{End}');
    await waitFor(() => expect(option('Item 999')).toHaveFocus());
    expect(option('Item 999')).toHaveAttribute('aria-posinset', '1000');
    expect(screen.getAllByRole('option').length).toBeLessThan(30);
  });

  // APG listbox: the stop is the selected option (the first with none), not the last focused.
  it('the stop row stays rendered while scrolled away, so Tab enters on it', async () => {
    render(
      <>
        <Listbox aria-label='Many' items={THOUSAND} defaultValue='item-2' virtual />
        <button type='button'>After</button>
      </>,
    );
    act(() => option('Item 2').focus());
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    expect(option('Item 4')).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
    act(() => scrollTo(screen.getByRole('listbox'), 20000));
    expect(screen.queryByRole('option', { name: 'Item 4' })).toBe(null);
    expect(option('Item 2')).toHaveAttribute('tabindex', '0');
    await userEvent.tab({ shift: true });
    expect(option('Item 2')).toHaveFocus();
  });

  it('virtual without items warns once and renders every row', () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    const view = (label: string) => (
      <Listbox aria-label={label} virtual>
        {THOUSAND.slice(0, 50).map(item => (
          <ListboxItem key={item.value} value={item.value}>
            <ListboxLabel>{item.label}</ListboxLabel>
          </ListboxItem>
        ))}
      </Listbox>
    );
    try {
      const { rerender } = render(view('Many'));
      rerender(view('Many again'));
      expect(screen.getAllByRole('option')).toHaveLength(50);
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('virtual'));
    } finally {
      warn.mockRestore();
    }
  });

  it('virtual with a horizontal orientation warns and renders every row in a row', () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    try {
      render(
        <Listbox
          aria-label='Many'
          data-testid='list'
          orientation='horizontal'
          items={THOUSAND.slice(0, 50)}
          virtual
        />,
      );
      expect(screen.getAllByRole('option')).toHaveLength(50);
      expect(screen.getByTestId('list')).toHaveClass('flex-row');
      expect(screen.getByTestId('list')).not.toHaveClass('overflow-y-auto');
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('horizontal'));
    } finally {
      warn.mockRestore();
    }
  });

  it('the non-virtual components render the same DOM as before', () => {
    render(labStory(ListboxStories.Basic));
    // useId's counter runs across the file, so ids are normalized.
    expect(screen.getByRole('listbox').outerHTML.replace(/_r_[\da-z]+_/g, 'ID')).toMatchSnapshot();
  });
});

describe('The virtualized stories', () => {
  let restore: () => void;
  beforeEach(() => {
    restore = stubScrollers();
  });
  afterEach(() => restore());

  it('Virtualized windows 10000 options and counts the selection', async () => {
    render(labStory(ListboxStories.Virtualized));
    expect(screen.getAllByRole('option').length).toBeLessThan(30);
    expect(screen.getByTestId('selected-count')).toHaveTextContent('0 selected');
    act(() => option('Item 1').focus());
    await userEvent.keyboard('{Control>}a{/Control}');
    expect(screen.getByTestId('selected-count')).toHaveTextContent('10000 selected');
  });

  it('VirtualizedMeasured windows rows with descriptions', () => {
    render(labStory(ListboxStories.VirtualizedMeasured));
    const rows = screen.getAllByRole('option');
    expect(rows.length).toBeLessThan(30);
    expect(rows[3]).toHaveTextContent(/^Item 4(Measured as it renders.*){4}/);
    expect(rows[3]).toHaveAttribute('aria-setsize', '10000');
  });
});

// Paged loading (step 8): the lab Select's status rows, after the last row, on a scrolling root.
const PAGE: ListboxItemData[] = THOUSAND.slice(0, 4);

describe('Paging (onLoadMore, status)', () => {
  let restore: () => void;
  beforeEach(() => {
    restore = stubScrollers();
  });
  afterEach(() => restore());

  it('loading: three outline rows after the last option, none of them an option', () => {
    render(
      <Listbox
        aria-label='Paged'
        data-testid='list'
        items={PAGE}
        status='loading'
        onLoadMore={rs.fn()}
      />,
    );
    const loading = screen.getByTestId('list--loading-more');
    expect(loading).toHaveAttribute('data-slot', 'listbox-loading-more');
    expect(loading.children).toHaveLength(3);
    expect(within(loading).queryAllByRole('option')).toEqual([]);
    const options = screen.getAllByRole('option');
    expect(options).toHaveLength(4);
    expect(options[0]).toHaveAttribute('aria-setsize', '4');
    expect(loading.previousElementSibling).toBe(options.at(-1));
    expect(screen.getByRole('listbox')).toHaveAttribute('aria-busy', 'true');
  });

  it('error: Couldn’t load and a Retry that asks for the page again, focus kept in the list', async () => {
    const onLoadMore = rs.fn();
    render(
      <Listbox
        aria-label='Paged'
        data-testid='list'
        items={PAGE}
        status='error'
        onLoadMore={onLoadMore}
      />,
    );
    const row = screen.getByTestId('list--load-error');
    expect(row).toHaveAttribute('data-slot', 'listbox-load-error');
    expect(row).toHaveTextContent('Couldn’t load');
    const retry = within(row).getByRole('button', { name: 'Retry' });
    expect(retry).toHaveAttribute('data-testid', 'list--load-more-retry');
    expect(retry).toHaveAttribute('type', 'button');
    await userEvent.click(retry);
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    expect(option('Item 0')).toHaveFocus();
  });

  it('with virtual, the rows come after the sizer, and the root’s scroll to the end asks once', () => {
    const onLoadMore = rs.fn();
    const { rerender } = render(
      <Listbox
        aria-label='Paged'
        data-testid='list'
        items={THOUSAND}
        virtual
        onLoadMore={onLoadMore}
      />,
    );
    const root = screen.getByRole('listbox');
    rs.spyOn(root, 'scrollHeight', 'get').mockReturnValue(400);
    act(() => scrollTo(root, 270));
    act(() => scrollTo(root, 280));
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    rerender(
      <Listbox
        aria-label='Paged'
        data-testid='list'
        items={THOUSAND}
        virtual
        status='loading'
        onLoadMore={onLoadMore}
      />,
    );
    expect(screen.getByTestId('list--loading-more').previousElementSibling).toHaveAttribute(
      'data-slot',
      'virtual-sizer',
    );
  });

  it('End on the last option asks once', async () => {
    const onLoadMore = rs.fn();
    render(<Listbox aria-label='Paged' items={PAGE} onLoadMore={onLoadMore} />);
    act(() => option('Item 0').focus());
    await userEvent.keyboard('{End}');
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['items', undefined],
    [
      'ListboxItem children',
      PAGE.map(item => (
        <ListboxItem key={item.value} value={item.value}>
          {item.label}
        </ListboxItem>
      )),
    ],
  ])(
    'without virtual (%s), a status change keeps the focused option’s node and focus',
    (_, children) => {
      const paged = (status?: 'loading' | 'error') => (
        <Listbox aria-label='Paged' items={PAGE} status={status} onLoadMore={rs.fn()}>
          {children}
        </Listbox>
      );
      const { rerender } = render(paged());
      const last = option('Item 3');
      act(() => last.focus());
      for (const status of ['loading', undefined, 'error', undefined] as const) {
        rerender(paged(status));
        expect(option('Item 3')).toBe(last);
        expect(last).toHaveFocus();
      }
    },
  );

  it('without the props: no rows, no aria-busy', () => {
    render(<Listbox aria-label='Paged' data-testid='list' items={PAGE} />);
    expect(screen.queryByTestId('list--loading-more')).toBe(null);
    expect(screen.queryByTestId('list--load-error')).toBe(null);
    expect(screen.getByRole('listbox')).not.toHaveAttribute('aria-busy');
  });
});

describe('The InfiniteScroll story', () => {
  let restore: () => void;
  beforeEach(() => {
    restore = stubScrollers();
  });
  afterEach(() => restore());

  it('loads 50 a page, and End asks for the next', async () => {
    render(labStory(ListboxStories.InfiniteScroll));
    expect(screen.getByTestId('listbox--loading-more')).toBeInTheDocument();
    const first = await screen.findByRole('option', { name: 'Item 1' }, { timeout: 2000 });
    expect(first).toHaveAttribute('aria-setsize', '50');
    expect(screen.queryByTestId('listbox--loading-more')).toBe(null);
    act(() => first.focus());
    await userEvent.keyboard('{End}');
    expect(await screen.findByTestId('listbox--loading-more')).toBeInTheDocument();
    await waitFor(
      () => expect(screen.getAllByRole('option')[0]).toHaveAttribute('aria-setsize', '100'),
      { timeout: 2000 },
    );
    expect(option('Item 50')).toHaveFocus();
  });
});

// Find in page (step 8, R109/R111): stand-ins for the rows out of view; jsdom stands in for Chromium.
const standInOf = (root: Element, text: string) =>
  [...root.querySelectorAll<HTMLElement>('[data-findable-layer] > div > div')].find(
    el => el.textContent === text,
  );

describe('Find in page (virtual.findable)', () => {
  let restore: () => void;
  let unstub: () => void;
  beforeEach(() => {
    restore = stubScrollers();
    unstub = stubFindInPage();
  });
  afterEach(() => {
    unstub();
    restore();
  });

  it('without findable, the virtual DOM is the same as before', () => {
    render(<Listbox aria-label='Many' data-testid='list' items={THOUSAND} virtual />);
    const root = screen.getByRole('listbox');
    expect(root.querySelector('[data-findable-layer]')).toBe(null);
    expect(root.outerHTML.replace(/_r_[\da-z]+_/g, 'ID')).toMatchSnapshot();
  });

  it('each label is one Text node, in its row or in a stand-in, and the rows read their label', async () => {
    render(
      <Listbox
        aria-label='Many'
        data-testid='list'
        items={THOUSAND}
        virtual={{ findable: true }}
      />,
    );
    const root = screen.getByRole('listbox');
    await waitFor(() => expect(root.querySelectorAll('[data-findable-layer]')).toHaveLength(2));
    const label = within(option('Item 3')).getByTestId('list--option-text');
    expect(label).toHaveTextContent(/^Item 3$/);
    for (const text of ['Item 0', 'Item 3', 'Item 500', 'Item 999']) {
      expect(textNodes(root, text), text).toHaveLength(1);
    }
    expect(textNodes(root, 'Item 3')[0]?.parentElement).toBe(label);
    expect(
      textNodes(root, 'Item 500')[0]?.parentElement?.closest('[data-findable-layer]'),
    ).not.toBe(null);
  });

  it('without find in page, the label slots just hold their text', () => {
    unstub();
    render(<Listbox aria-label='Many' items={THOUSAND} virtual={{ findable: true }} />);
    const root = screen.getByRole('listbox');
    expect(option('Item 3')).toHaveTextContent('Item 3');
    expect(textNodes(root, 'Item 3')).toHaveLength(1);
    expect(textNodes(root, 'Item 500')).toEqual([]);
  });

  it('the layers sit in a wrapper around the sizer alone, and the status rows come after it', async () => {
    render(
      <Listbox
        aria-label='Many'
        data-testid='list'
        items={THOUSAND}
        virtual={{ findable: true }}
        status='loading'
        onLoadMore={rs.fn()}
      />,
    );
    const root = screen.getByRole('listbox');
    await waitFor(() => expect(root.querySelectorAll('[data-findable-layer]')).toHaveLength(2));
    const sizer = query(root, '[data-slot=virtual-sizer]', HTMLElement);
    const wrapper = ofType(sizer.parentElement, HTMLElement, 'the wrapper');
    expect(wrapper).not.toBe(root);
    expect(wrapper.children).toHaveLength(3);
    expect(wrapper.firstElementChild).toHaveAttribute('data-findable-layer');
    expect(wrapper.children[1]).toBe(sizer);
    expect(wrapper.lastElementChild).toHaveAttribute('data-findable-layer');
    expect(screen.getByTestId('list--loading-more').previousElementSibling).toBe(wrapper);
  });

  it('new items keep the layers, and the stand-ins follow them', async () => {
    const { rerender } = render(
      <Listbox aria-label='Many' items={THOUSAND} virtual={{ findable: true }} />,
    );
    const root = screen.getByRole('listbox');
    await waitFor(() => expect(standInOf(root, 'Item 500')).toBeDefined());
    const layer = root.querySelector('[data-findable-layer]');
    rerender(
      <Listbox
        aria-label='Many'
        items={[...THOUSAND, { value: 'item-new', label: 'Item new' }]}
        virtual={{ findable: true }}
      />,
    );
    expect(root.querySelector('[data-findable-layer]')).toBe(layer);
    await waitFor(() => expect(standInOf(root, 'Item new')).toBeDefined());
  });

  it('the FindInPage story windows 10000 options, each findable', async () => {
    render(labStory(ListboxStories.FindInPage));
    const root = screen.getByRole('listbox');
    expect(screen.getAllByRole('option').length).toBeLessThan(30);
    await waitFor(() => expect(standInOf(root, 'Item 7500')).toBeDefined());
  });

  it('a match renders its row with data-found, until a press in the list', async () => {
    render(<Listbox aria-label='Many' items={THOUSAND} virtual={{ findable: true }} />);
    const root = screen.getByRole('listbox');
    await waitFor(() => expect(standInOf(root, 'Item 500')).toBeDefined());
    act(() => {
      standInOf(root, 'Item 500')?.dispatchEvent(new Event('beforematch', { bubbles: true }));
    });
    const row = await waitFor(() => option('Item 500'));
    expect(row.parentElement).toHaveAttribute('data-found');
    expect(
      screen.getAllByRole('option').filter(el => el.parentElement?.hasAttribute('data-found')),
    ).toHaveLength(1);
    act(() => {
      root.dispatchEvent(new Event('pointerdown'));
    });
    expect(row.parentElement).not.toHaveAttribute('data-found');
  });
});

describe('Keyed details names', () => {
  it('pins the reason union to its senders and the details to it', () => {
    type Pins = [
      Equals<ListboxValueChangeReason, 'item-press' | 'list-navigation' | 'imperative'>,
      Equals<ListboxValueChangeDetails, ChangeDetails<ListboxValueChangeReason>>,
      Equals<ListboxHighlightDetails, ListHighlightDetails>,
    ];
    const pins: Pins = [true, true, true];
    expect(pins.every(Boolean)).toBe(true);
  });

  it('the unkeyed details name is gone', () => {
    // ListboxChangeDetails → ListboxValueChangeDetails
    expect(readFileSync(join(__dirname, 'index.ts'), 'utf8')).not.toMatch(
      /\bListboxChangeDetails\b/,
    );
  });
});
