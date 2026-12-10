import type { FC } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DsStories from '../../../components/List/List.stories';
import { VStack } from '../../../components/Stack';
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

// The DS stories, rendered as components next to the lab version.
const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary mb-8';

/** Unordered, no marker, 4px between items. */
export const Basic: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <List data-testid='lab-list'>
        <ListItem>First item</ListItem>
        <ListItem>Second item</ListItem>
        <ListItem>Third item</ListItem>
      </List>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Basic />
    </div>
  </VStack>
);

/** `variant='ordered'` renders an `ol`; `marker='decimal'` draws the numbers. */
export const Ordered: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <List variant='ordered' marker='decimal'>
        <ListItem>First step</ListItem>
        <ListItem>Second step</ListItem>
        <ListItem>Third step</ListItem>
      </List>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Ordered />
    </div>
  </VStack>
);

/** `marker='disc'` turns the bullets on and indents by 24px. */
export const WithDisc: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <List marker='disc'>
        <ListItem>Apples</ListItem>
        <ListItem>Bananas</ListItem>
        <ListItem>Cherries</ListItem>
      </List>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.WithDisc />
    </div>
  </VStack>
);

/** `ListIcon` in place of the marker, coloured by what the row says. */
export const WithIcons: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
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
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.WithIcons />
    </div>
  </VStack>
);

/** Three of the seven spacing steps; the gap sits between items only. */
export const Spacing: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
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
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Spacing />
    </div>
  </VStack>
);
