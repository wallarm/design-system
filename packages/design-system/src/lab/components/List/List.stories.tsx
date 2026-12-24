import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { VStack } from '../../../components/Stack';
import * as DS from '../../../index';
import { List, ListIcon, ListItem } from './index';

const DESCRIPTION = [
  'The lab List above, the DS `List` story below.',
  '`List`, `ListItem` and `ListIcon` are the DS files, re-exported: the same `ul`/`ol` with `role="list"`, the same spacing and marker classes.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/List',
  component: List,
  subcomponents: { ListItem, ListIcon },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof List>;

export default meta;

const label = 'text-xs text-text-secondary mb-8';

/** Unordered, no marker, 4px between items. */
export const Basic: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <List data-testid='lab-list'>
        <ListItem>First item</ListItem>
        <ListItem>Second item</ListItem>
        <ListItem>Third item</ListItem>
      </List>
    </div>
    {/* DS: Basic (from components/List/List.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.List>
        <DS.ListItem>First item</DS.ListItem>
        <DS.ListItem>Second item</DS.ListItem>
        <DS.ListItem>Third item</DS.ListItem>
      </DS.List>
    </div>
  </DS.VStack>
);

/** `variant='ordered'` renders an `ol`; `marker='decimal'` draws the numbers. */
export const Ordered: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <List variant='ordered' marker='decimal'>
        <ListItem>First step</ListItem>
        <ListItem>Second step</ListItem>
        <ListItem>Third step</ListItem>
      </List>
    </div>
    {/* DS: Ordered (from components/List/List.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.List variant='ordered' marker='decimal'>
        <DS.ListItem>First step</DS.ListItem>
        <DS.ListItem>Second step</DS.ListItem>
        <DS.ListItem>Third step</DS.ListItem>
      </DS.List>
    </div>
  </DS.VStack>
);

/** `marker='disc'` turns the bullets on and indents by 24px. */
export const WithDisc: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <List marker='disc'>
        <ListItem>Apples</ListItem>
        <ListItem>Bananas</ListItem>
        <ListItem>Cherries</ListItem>
      </List>
    </div>
    {/* DS: WithDisc (from components/List/List.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.List marker='disc'>
        <DS.ListItem>Apples</DS.ListItem>
        <DS.ListItem>Bananas</DS.ListItem>
        <DS.ListItem>Cherries</DS.ListItem>
      </DS.List>
    </div>
  </DS.VStack>
);

/** `ListIcon` in place of the marker, coloured by what the row says. */
export const WithIcons: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <List>
        <ListItem>
          <ListIcon className='text-text-success'>&#10003;</ListIcon>
          Completed task
        </ListItem>
        <ListItem>
          <ListIcon className='text-text-warning'>&#9888;</ListIcon>
          Pending review
        </ListItem>
        <ListItem>
          <ListIcon className='text-text-danger'>&#10007;</ListIcon>
          Failed check
        </ListItem>
      </List>
    </div>
    {/* DS: WithIcons (from components/List/List.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.List>
        <DS.ListItem>
          <DS.ListIcon className='text-text-success'>&#10003;</DS.ListIcon>
          Completed task
        </DS.ListItem>
        <DS.ListItem>
          <DS.ListIcon className='text-text-warning'>&#9888;</DS.ListIcon>
          Pending review
        </DS.ListItem>
        <DS.ListItem>
          <DS.ListIcon className='text-text-danger'>&#10007;</DS.ListIcon>
          Failed check
        </DS.ListItem>
      </DS.List>
    </div>
  </DS.VStack>
);

/** Three of the seven spacing steps; the gap sits between items only. */
export const Spacing: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='flex gap-48'>
        <div>
          <p className='sb-annotation mb-8'>spacing=0</p>
          <List spacing={0}>
            <ListItem>Item A</ListItem>
            <ListItem>Item B</ListItem>
            <ListItem>Item C</ListItem>
          </List>
        </div>
        <div>
          <p className='sb-annotation mb-8'>spacing=8</p>
          <List spacing={8}>
            <ListItem>Item A</ListItem>
            <ListItem>Item B</ListItem>
            <ListItem>Item C</ListItem>
          </List>
        </div>
        <div>
          <p className='sb-annotation mb-8'>spacing=16</p>
          <List spacing={16}>
            <ListItem>Item A</ListItem>
            <ListItem>Item B</ListItem>
            <ListItem>Item C</ListItem>
          </List>
        </div>
      </div>
    </div>
    {/* DS: Spacing (from components/List/List.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='flex gap-48'>
        <div>
          <p className='sb-annotation mb-8'>spacing=0</p>
          <DS.List spacing={0}>
            <DS.ListItem>Item A</DS.ListItem>
            <DS.ListItem>Item B</DS.ListItem>
            <DS.ListItem>Item C</DS.ListItem>
          </DS.List>
        </div>
        <div>
          <p className='sb-annotation mb-8'>spacing=8</p>
          <DS.List spacing={8}>
            <DS.ListItem>Item A</DS.ListItem>
            <DS.ListItem>Item B</DS.ListItem>
            <DS.ListItem>Item C</DS.ListItem>
          </DS.List>
        </div>
        <div>
          <p className='sb-annotation mb-8'>spacing=16</p>
          <DS.List spacing={16}>
            <DS.ListItem>Item A</DS.ListItem>
            <DS.ListItem>Item B</DS.ListItem>
            <DS.ListItem>Item C</DS.ListItem>
          </DS.List>
        </div>
      </div>
    </div>
  </DS.VStack>
);
