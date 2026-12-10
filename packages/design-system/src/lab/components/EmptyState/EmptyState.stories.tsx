import type { FC } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/Card';
import * as DsStories from '../../../components/EmptyState/EmptyState.stories';
import { HStack, VStack } from '../../../components/Stack';
import { ScanLine, Shapes, Zap } from '../../../icons';
import { cn } from '../../../utils/cn';
import { Button } from '../Button';
import { Field, FieldLabel } from '../Field';
import {
  createListCollection,
  Select,
  SelectButton,
  SelectContent,
  SelectPositioner,
} from '../Select';
import {
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateIllustration,
  EmptyStateLink,
  EmptyStateMessage,
  type EmptyStateProps,
  EmptyStateTitle,
} from './index';

const DESCRIPTION = [
  'The lab EmptyState above, the DS `EmptyState` story below.',
  'The twin re-exports the DS parts (static markup, no Ark and no behavior), so markup, classes and look are the same code;',
  '`EmptyStateLink` sits on the lab `Link`, and the lab half’s buttons, field and select are the lab twins.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/EmptyState',
  component: EmptyState,
  subcomponents: {
    EmptyStateIllustration,
    EmptyStateMessage,
    EmptyStateTitle,
    EmptyStateDescription,
    EmptyStateActions,
    EmptyStateLink,
  },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
  argTypes: {
    type: { control: 'select', options: ['collection-empty', 'no-results'] },
    children: { control: false },
    ref: { control: false },
  },
} satisfies Meta<typeof EmptyState>;

export default meta;

// The DS stories, rendered as components next to the lab version; the controls reach both.
const Ds = DsStories as unknown as Record<
  Exclude<keyof typeof DsStories, 'default'>,
  FC<EmptyStateProps>
>;

const label = 'text-xs text-text-secondary mb-8';

/** The full page-level form, lab above and DS below. */
export const CollectionEmpty: StoryFn<EmptyStateProps> = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <EmptyState {...args} data-testid='empty-state'>
        <EmptyStateIllustration>
          <Shapes />
        </EmptyStateIllustration>
        <EmptyStateMessage>
          <EmptyStateTitle>Title text goes here</EmptyStateTitle>
          <EmptyStateDescription>
            Description text explains what happened and what the user can do next.
            <br />
            One to two sentences maximum.
          </EmptyStateDescription>
        </EmptyStateMessage>
        <EmptyStateActions>
          <Button size='medium'>Reset filters</Button>
          <Button size='medium' variant='outline' color='neutral'>
            Refresh
          </Button>
        </EmptyStateActions>
        <EmptyStateLink href='#'>Link</EmptyStateLink>
      </EmptyState>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.CollectionEmpty {...args} />
    </div>
  </VStack>
);
CollectionEmpty.args = DsStories.CollectionEmpty.args;

/** The page-level "no filter matches" state, lab above and DS below. */
export const NoFilterResults: StoryFn<EmptyStateProps> = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <EmptyState {...args} data-testid='empty-state'>
        <EmptyStateIllustration>
          <Zap />
        </EmptyStateIllustration>
        <EmptyStateMessage>
          <EmptyStateTitle>No attacks found</EmptyStateTitle>
          <EmptyStateDescription>Try to apply different filter or reset it.</EmptyStateDescription>
        </EmptyStateMessage>
        <EmptyStateActions>
          <Button size='medium' variant='outline' color='neutral'>
            Refresh
          </Button>
        </EmptyStateActions>
      </EmptyState>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.NoFilterResults {...args} />
    </div>
  </VStack>
);
NoFilterResults.args = DsStories.NoFilterResults.args;

/** The compact state at its spec default, lab above and DS below. */
export const Minimal: StoryFn<EmptyStateProps> = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <EmptyState {...args} data-testid='empty-state'>
        <EmptyStateMessage>
          <EmptyStateTitle>No results</EmptyStateTitle>
          <EmptyStateDescription>Short description</EmptyStateDescription>
        </EmptyStateMessage>
      </EmptyState>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Minimal {...args} />
    </div>
  </VStack>
);
Minimal.args = DsStories.Minimal.args;

const emptyCollection = createListCollection({ items: [] });

/** The compact form in a chart card and an empty select, lab above and DS below. */
export const NoResultsExamples: StoryFn<EmptyStateProps> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={32} align='start'>
        <Card className='w-[340px]'>
          <CardHeader>
            <CardTitle>Bar chart</CardTitle>
          </CardHeader>
          <CardContent className='flex items-center justify-center py-48'>
            <EmptyState type='no-results' data-testid='empty-state'>
              <EmptyStateMessage>
                <EmptyStateDescription>No data found for selected period</EmptyStateDescription>
              </EmptyStateMessage>
            </EmptyState>
          </CardContent>
        </Card>
        <VStack gap={4} className='w-[260px]'>
          <Field>
            <FieldLabel>Label</FieldLabel>
            <Select collection={emptyCollection}>
              <SelectButton placeholder='Select' data-testid='empty-select-button' />
              <SelectPositioner className='w-[260px]'>
                <SelectContent />
              </SelectPositioner>
            </Select>
          </Field>
        </VStack>
      </HStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.NoResultsExamples />
    </div>
  </VStack>
);

const SURFACES = ['bg-bg-surface-1', 'bg-bg-light-primary'] as const;

/** The medallion on the card and page surfaces, lab above and DS below. */
export const Medallion: StoryFn<EmptyStateProps> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={0} className='w-[330px] overflow-hidden rounded-16 border border-border-primary'>
        {SURFACES.map(surface => (
          <div key={surface} className={cn('flex flex-1 justify-center py-28', surface)}>
            <EmptyStateIllustration>
              <ScanLine />
            </EmptyStateIllustration>
          </div>
        ))}
      </HStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Medallion />
    </div>
  </VStack>
);
