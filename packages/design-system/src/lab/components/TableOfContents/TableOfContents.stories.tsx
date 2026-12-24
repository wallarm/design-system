import { type ReactNode, useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { VStack } from '../../../components/Stack';
import { Text } from '../../../components/Text';
import { useScrollSpy } from '../../../hooks';
import * as DS from '../../../index';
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
const label = 'pb-8 text-xs text-text-secondary';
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
  // DS: Basic (from components/TableOfContents/TableOfContents.stories.tsx) with args
  const [dsValue, setDsValue] = useState('findings');
  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <TableOfContents {...args} value={value} onValueChange={setValue} data-testid='toc'>
          {SECTIONS.map(section => (
            <TableOfContentsItem key={section.id} value={section.id}>
              {section.label}
            </TableOfContentsItem>
          ))}
        </TableOfContents>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.TableOfContents {...args} value={dsValue} onValueChange={setDsValue} data-testid='toc'>
          {SECTIONS.map(section => (
            <DS.TableOfContentsItem key={section.id} value={section.id}>
              {section.label}
            </DS.TableOfContentsItem>
          ))}
        </DS.TableOfContents>
      </div>
    </VStack>
  );
};

/** The page passes each `number` itself — nothing is counted — and it stays on the first line. */
export const Numbered: Story = (args: TableOfContentsProps) => {
  const [value, setValue] = useState('findings');
  // DS: Numbered (from components/TableOfContents/TableOfContents.stories.tsx) with args
  const [dsValue, setDsValue] = useState('findings');
  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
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
        </TableOfContents>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.TableOfContents {...args} value={dsValue} onValueChange={setDsValue} data-testid='toc'>
          <DS.TableOfContentsItem value='tldr'>TL;DR</DS.TableOfContentsItem>
          <DS.TableOfContentsItem value='findings' number='1'>
            Findings
          </DS.TableOfContentsItem>
          <DS.TableOfContentsItem value='impact' number='2'>
            Impact
          </DS.TableOfContentsItem>
          <DS.TableOfContentsItem value='remediation' number='3'>
            Remediation
          </DS.TableOfContentsItem>
        </DS.TableOfContents>
      </div>
    </VStack>
  );
};

/** Two levels at most: `level={2}` indents a subsection under its parent on the same rail. */
export const Levels: Story = (args: TableOfContentsProps) => {
  const [value, setValue] = useState('critical');
  // DS: Levels (from components/TableOfContents/TableOfContents.stories.tsx) with args
  const [dsValue, setDsValue] = useState('critical');
  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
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
        </TableOfContents>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.TableOfContents {...args} value={dsValue} onValueChange={setDsValue} data-testid='toc'>
          <DS.TableOfContentsItem value='findings' number='1'>
            Findings
          </DS.TableOfContentsItem>
          <DS.TableOfContentsItem value='critical' number='1.1' level={2}>
            Critical
          </DS.TableOfContentsItem>
          <DS.TableOfContentsItem value='high' number='1.2' level={2}>
            High
          </DS.TableOfContentsItem>
          <DS.TableOfContentsItem value='impact' number='2'>
            Impact
          </DS.TableOfContentsItem>
          <DS.TableOfContentsItem value='scope' number='2.1' level={2}>
            Scope
          </DS.TableOfContentsItem>
        </DS.TableOfContents>
      </div>
    </VStack>
  );
};

/** A dash per section, longest for the active one; hover or tap the dashes to read the rows in a popover. */
export const Minimized: Story = (args: TableOfContentsProps) => {
  const [value, setValue] = useState('findings');
  // DS: Minimized (from components/TableOfContents/TableOfContents.stories.tsx) with args
  const [dsValue, setDsValue] = useState('findings');
  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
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
        </TableOfContents>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.TableOfContents
          defaultView='minimized'
          {...args}
          value={dsValue}
          onValueChange={setDsValue}
          data-testid='toc'
        >
          <DS.TableOfContentsItem value='tldr'>TL;DR</DS.TableOfContentsItem>
          <DS.TableOfContentsItem value='findings' number='1'>
            Findings
          </DS.TableOfContentsItem>
          <DS.TableOfContentsItem value='critical' number='1.1' level={2}>
            Critical
          </DS.TableOfContentsItem>
          <DS.TableOfContentsItem value='impact' number='2'>
            Impact
          </DS.TableOfContentsItem>
        </DS.TableOfContents>
      </div>
    </VStack>
  );
};

/** Labels wrap to two lines, then end in an ellipsis; the rail grows with the row. */
export const LongLabels: Story = (args: TableOfContentsProps) => {
  const [value, setValue] = useState('short');
  // DS: LongLabels (from components/TableOfContents/TableOfContents.stories.tsx) with args
  const [dsValue, setDsValue] = useState('short');
  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <TableOfContents {...args} value={value} onValueChange={setValue} data-testid='toc'>
          <TableOfContentsItem value='short'>Summary</TableOfContentsItem>
          <TableOfContentsItem value='two-lines' number='1'>
            Attacks blocked by the filtering node
          </TableOfContentsItem>
          <TableOfContentsItem value='clamped' number='1.1' level={2}>
            Requests from the top ten source addresses that hit the API in the last thirty days
          </TableOfContentsItem>
        </TableOfContents>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.TableOfContents {...args} value={dsValue} onValueChange={setDsValue} data-testid='toc'>
          <DS.TableOfContentsItem value='short'>Summary</DS.TableOfContentsItem>
          <DS.TableOfContentsItem value='two-lines' number='1'>
            Attacks blocked by the filtering node
          </DS.TableOfContentsItem>
          <DS.TableOfContentsItem value='clamped' number='1.1' level={2}>
            Requests from the top ten source addresses that hit the API in the last thirty days
          </DS.TableOfContentsItem>
        </DS.TableOfContents>
      </div>
    </VStack>
  );
};

/** The list scrolls inside the height its parent gives it, while the header stays put. */
export const LongList: Story = (args: TableOfContentsProps) => {
  const [value, setValue] = useState('section-1');
  // DS: LongList (from components/TableOfContents/TableOfContents.stories.tsx) with args
  const [dsValue, setDsValue] = useState('section-1');
  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='flex h-240'>
          <TableOfContents {...args} value={value} onValueChange={setValue} data-testid='toc'>
            {LONG_LIST.map(section => (
              <TableOfContentsItem key={section.id} value={section.id}>
                {section.label}
              </TableOfContentsItem>
            ))}
          </TableOfContents>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='flex h-240'>
          <DS.TableOfContents
            {...args}
            value={dsValue}
            onValueChange={setDsValue}
            data-testid='toc'
          >
            {LONG_LIST.map(section => (
              <DS.TableOfContentsItem key={section.id} value={section.id}>
                {section.label}
              </DS.TableOfContentsItem>
            ))}
          </DS.TableOfContents>
        </div>
      </div>
    </VStack>
  );
};

/** The usual wiring: `useScrollSpy` reads the scrolling container and feeds `value` and `scrollTo` back in. */
export const WithScrollSpy: Story = () => {
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  const { activeId, scrollTo } = useScrollSpy({ ids: SECTION_IDS, root, offset: 16 });
  // DS: WithScrollSpy (from components/TableOfContents/TableOfContents.stories.tsx)
  const [dsRoot, setDsRoot] = useState<HTMLDivElement | null>(null);
  const { activeId: dsActiveId, scrollTo: dsScrollTo } = DS.useScrollSpy({
    ids: SECTION_IDS,
    root: dsRoot,
    offset: 16,
  });
  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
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
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='flex h-320 gap-24'>
          <DS.TableOfContents value={dsActiveId} onValueChange={dsScrollTo} data-testid='toc'>
            {SECTIONS.map(section => (
              <DS.TableOfContentsItem key={section.id} value={section.id}>
                {section.label}
              </DS.TableOfContentsItem>
            ))}
          </DS.TableOfContents>
          <div
            ref={setDsRoot}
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
                <DS.Text size='lg' weight='medium'>
                  {section.label}
                </DS.Text>
                <DS.Text color='secondary'>Body of the {section.label} section.</DS.Text>
              </section>
            ))}
          </div>
        </div>
      </div>
    </VStack>
  );
};

/** The same hook drives any control that takes a `value` — here the lab `SegmentedTabs` across the top of the page. */
export const WithSegmentedTabs: Story = () => {
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  const { activeId, scrollTo } = useScrollSpy({ ids: SECTION_IDS, root, offset: 16 });
  // DS: WithSegmentedTabs (from components/TableOfContents/TableOfContents.stories.tsx)
  const [dsRoot, setDsRoot] = useState<HTMLDivElement | null>(null);
  const { activeId: dsActiveId, scrollTo: dsScrollTo } = DS.useScrollSpy({
    ids: SECTION_IDS,
    root: dsRoot,
    offset: 16,
  });
  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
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
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='flex h-320 flex-col gap-12'>
          <DS.SegmentedTabs value={dsActiveId} onChange={dsScrollTo} data-testid='toc-tabs'>
            <DS.SegmentedTabsList>
              {SECTIONS.map(section => (
                <DS.SegmentedTabsTrigger key={section.id} value={section.id}>
                  {section.label}
                </DS.SegmentedTabsTrigger>
              ))}
            </DS.SegmentedTabsList>
          </DS.SegmentedTabs>
          <div
            ref={setDsRoot}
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
                <DS.Text size='lg' weight='medium'>
                  {section.label}
                </DS.Text>
                <DS.Text color='secondary'>Body of the {section.label} section.</DS.Text>
              </section>
            ))}
          </div>
        </div>
      </div>
    </VStack>
  );
};
