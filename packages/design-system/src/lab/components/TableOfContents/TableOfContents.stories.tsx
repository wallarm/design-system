import { type FC, type ReactNode, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { VStack } from '../../../components/Stack';
import * as DsStories from '../../../components/TableOfContents/TableOfContents.stories';
import { Text } from '../../../components/Text';
import { useScrollSpy } from '../../../hooks';
import { SegmentedTabs, SegmentedTabsList, SegmentedTabsTrigger } from '../SegmentedTabs';
import { TableOfContents, TableOfContentsItem, type TableOfContentsProps } from './index';

const DESCRIPTION = [
  'The lab TableOfContents above, the DS `TableOfContents` story below, in the same state.',
  'The item, its context and classes are the DS files re-exported (a native link), so the rows match by construction.',
  'The toggle is the lab Button, and the Minimized popover sits on the behaviors popover (lab `PopoverContent`) instead of Ark’s: it opens on hover or tap, leaves focus where it is, and a tap on the dashes is the toggle, not an outside press.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/TableOfContents',
  component: TableOfContents,
  subcomponents: { TableOfContentsItem },
  parameters: {
    layout: 'padded',
    docs: { description: { component: DESCRIPTION } },
  },
  argTypes: {
    value: { control: 'text', description: 'The active item’s value. Controlled only.' },
    view: {
      control: 'inline-radio',
      options: ['full', 'minimized'],
      description: 'Controlled view.',
    },
    defaultView: {
      control: 'inline-radio',
      options: ['full', 'minimized'],
      description: 'Uncontrolled initial view. Default `full`.',
    },
    title: { control: 'text', description: 'Header label and the nav’s accessible name.' },
  },
} satisfies Meta<typeof TableOfContents>;

export default meta;

type Story = StoryFn<typeof meta>;

// The DS stories, rendered as components next to the lab version.
const Ds = DsStories as unknown as Record<
  Exclude<keyof typeof DsStories, 'default'>,
  FC<Partial<TableOfContentsProps>>
>;
const label = 'pb-8 text-xs text-text-secondary';

const side = (lab: ReactNode, ds: ReactNode) => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      {lab}
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      {ds}
    </div>
  </VStack>
);

const SECTIONS = [
  { id: 'tldr', label: 'TL;DR' },
  { id: 'findings', label: 'Findings' },
  { id: 'impact', label: 'Impact' },
  { id: 'remediation', label: 'Remediation' },
  { id: 'appendix', label: 'Appendix' },
] as const;

const LONG_LIST = Array.from({ length: 30 }, (_, i) => ({
  id: `section-${i + 1}`,
  label: `Section ${i + 1}`,
}));

const SECTION_IDS = SECTIONS.map(section => section.id);

/** The smallest set — one row per section, the active row marked on the rail; a click moves it. */
export const Basic: Story = (args: TableOfContentsProps) => {
  const [value, setValue] = useState('findings');
  return side(
    <TableOfContents {...args} value={value} onValueChange={setValue} data-testid='toc'>
      {SECTIONS.map(section => (
        <TableOfContentsItem key={section.id} value={section.id}>
          {section.label}
        </TableOfContentsItem>
      ))}
    </TableOfContents>,
    <Ds.Basic {...args} />,
  );
};

/** The page passes each `number` itself — nothing is counted — and it stays on the first line. */
export const Numbered: Story = (args: TableOfContentsProps) => {
  const [value, setValue] = useState('findings');
  return side(
    <TableOfContents {...args} value={value} onValueChange={setValue} data-testid='toc'>
      <TableOfContentsItem value='tldr'>TL;DR</TableOfContentsItem>
      <TableOfContentsItem value='findings' number='1'>
        Findings
      </TableOfContentsItem>
      <TableOfContentsItem value='impact' number='2'>
        Impact
      </TableOfContentsItem>
      <TableOfContentsItem value='remediation' number='3'>
        Remediation
      </TableOfContentsItem>
    </TableOfContents>,
    <Ds.Numbered {...args} />,
  );
};

/** Two levels at most: `level={2}` indents a subsection under its parent on the same rail. */
export const Levels: Story = (args: TableOfContentsProps) => {
  const [value, setValue] = useState('critical');
  return side(
    <TableOfContents {...args} value={value} onValueChange={setValue} data-testid='toc'>
      <TableOfContentsItem value='findings' number='1'>
        Findings
      </TableOfContentsItem>
      <TableOfContentsItem value='critical' number='1.1' level={2}>
        Critical
      </TableOfContentsItem>
      <TableOfContentsItem value='high' number='1.2' level={2}>
        High
      </TableOfContentsItem>
      <TableOfContentsItem value='impact' number='2'>
        Impact
      </TableOfContentsItem>
      <TableOfContentsItem value='scope' number='2.1' level={2}>
        Scope
      </TableOfContentsItem>
    </TableOfContents>,
    <Ds.Levels {...args} />,
  );
};

/** A dash per section, longest for the active one; hover or tap the dashes to read the rows in a popover. */
export const Minimized: Story = (args: TableOfContentsProps) => {
  const [value, setValue] = useState('findings');
  return side(
    <TableOfContents
      defaultView='minimized'
      {...args}
      value={value}
      onValueChange={setValue}
      data-testid='toc'
    >
      <TableOfContentsItem value='tldr'>TL;DR</TableOfContentsItem>
      <TableOfContentsItem value='findings' number='1'>
        Findings
      </TableOfContentsItem>
      <TableOfContentsItem value='critical' number='1.1' level={2}>
        Critical
      </TableOfContentsItem>
      <TableOfContentsItem value='impact' number='2'>
        Impact
      </TableOfContentsItem>
    </TableOfContents>,
    <Ds.Minimized {...args} />,
  );
};

/** Labels wrap to two lines, then end in an ellipsis; the rail grows with the row. */
export const LongLabels: Story = (args: TableOfContentsProps) => {
  const [value, setValue] = useState('short');
  return side(
    <TableOfContents {...args} value={value} onValueChange={setValue} data-testid='toc'>
      <TableOfContentsItem value='short'>Summary</TableOfContentsItem>
      <TableOfContentsItem value='two-lines' number='1'>
        Attacks blocked by the filtering node
      </TableOfContentsItem>
      <TableOfContentsItem value='clamped' number='1.1' level={2}>
        Requests from the top ten source addresses that hit the API in the last thirty days
      </TableOfContentsItem>
    </TableOfContents>,
    <Ds.LongLabels {...args} />,
  );
};

/** The list scrolls inside the height its parent gives it, while the header stays put. */
export const LongList: Story = (args: TableOfContentsProps) => {
  const [value, setValue] = useState('section-1');
  return side(
    <div className='flex h-240'>
      <TableOfContents {...args} value={value} onValueChange={setValue} data-testid='toc'>
        {LONG_LIST.map(section => (
          <TableOfContentsItem key={section.id} value={section.id}>
            {section.label}
          </TableOfContentsItem>
        ))}
      </TableOfContents>
    </div>,
    <Ds.LongList {...args} />,
  );
};

/** The usual wiring: `useScrollSpy` reads the scrolling container and feeds `value` and `scrollTo` back in. */
export const WithScrollSpy: Story = () => {
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  const { activeId, scrollTo } = useScrollSpy({ ids: SECTION_IDS, root, offset: 16 });
  return side(
    <div className='flex h-320 gap-24'>
      <TableOfContents value={activeId} onValueChange={scrollTo} data-testid='toc'>
        {SECTIONS.map(section => (
          <TableOfContentsItem key={section.id} value={section.id}>
            {section.label}
          </TableOfContentsItem>
        ))}
      </TableOfContents>
      <div
        ref={setRoot}
        data-testid='toc-content'
        className='flex-1 overflow-y-auto rounded-8 border border-border-primary p-16'
      >
        {SECTIONS.map(section => (
          <section
            key={section.id}
            id={section.id}
            data-testid={`toc-section-${section.id}`}
            className='min-h-200 pb-16'
          >
            <Text size='lg' weight='medium'>
              {section.label}
            </Text>
            <Text color='secondary'>Body of the {section.label} section.</Text>
          </section>
        ))}
      </div>
    </div>,
    <Ds.WithScrollSpy />,
  );
};

/** The same hook drives any control that takes a `value` — here the lab `SegmentedTabs` across the top of the page. */
export const WithSegmentedTabs: Story = () => {
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  const { activeId, scrollTo } = useScrollSpy({ ids: SECTION_IDS, root, offset: 16 });
  return side(
    <div className='flex h-320 flex-col gap-12'>
      <SegmentedTabs value={activeId} onValueChange={scrollTo} data-testid='toc-tabs'>
        <SegmentedTabsList>
          {SECTIONS.map(section => (
            <SegmentedTabsTrigger key={section.id} value={section.id}>
              {section.label}
            </SegmentedTabsTrigger>
          ))}
        </SegmentedTabsList>
      </SegmentedTabs>
      <div
        ref={setRoot}
        data-testid='toc-content'
        className='flex-1 overflow-y-auto rounded-8 border border-border-primary p-16'
      >
        {SECTIONS.map(section => (
          <section
            key={section.id}
            id={section.id}
            data-testid={`toc-section-${section.id}`}
            className='min-h-200 pb-16'
          >
            <Text size='lg' weight='medium'>
              {section.label}
            </Text>
            <Text color='secondary'>Body of the {section.label} section.</Text>
          </section>
        ))}
      </div>
    </div>,
    <Ds.WithSegmentedTabs />,
  );
};
