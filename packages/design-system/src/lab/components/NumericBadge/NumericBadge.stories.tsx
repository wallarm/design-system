import { type FC, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DsStories from '../../../components/NumericBadge/NumericBadge.stories';
import { HStack, VStack } from '../../../components/Stack';
import { Check } from '../../../icons';
import { cn } from '../../../utils/cn';
import { NumericBadge } from './index';

const DESCRIPTION = [
  'The lab NumericBadge above, the DS `NumericBadge` story below.',
  'The twin re-exports the DS component (a styled `div` or `asChild` element, no Ark): its only behavior, Enter and Space activating a clickable badge, is native key handling with no state for a behaviors primitive to own, so markup, classes, look and keys are the same code.',
].join(' ');

const combinations = [
  { type: 'solid', color: 'brand' },
  { type: 'solid', color: 'danger' },
  { type: 'secondary', color: 'neutral' },
  { type: 'secondary', color: 'neutral-alt' },
  { type: 'secondary', color: 'info' },
  { type: 'secondary', color: 'success' },
  { type: 'secondary', color: 'danger' },
  { type: 'secondary', color: 'brand' },
  { type: 'outline', color: 'neutral' },
  { type: 'outline', color: 'success' },
  { type: 'outline', color: 'danger' },
  { type: 'outline', color: 'brand' },
] as const;

const meta = {
  title: 'Behaviors/Components/NumericBadge',
  component: NumericBadge,
  argTypes: {
    type: { control: 'select', options: ['solid', 'secondary', 'outline'] },
    color: {
      control: 'select',
      options: ['neutral', 'neutral-alt', 'brand', 'info', 'success', 'danger'],
    },
    size: { control: 'select', options: ['default', 'small'] },
  },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof NumericBadge>;

export default meta;

// The DS stories, rendered as components next to the lab version.
const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary mb-8';

/** The default count, lab above and DS below. */
export const Basic: StoryFn<typeof meta> = args => (
  <VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <NumericBadge {...args}>1</NumericBadge>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Basic />
    </div>
  </VStack>
);

/** Both heights, lab above and DS below. */
export const Sizes: StoryFn<typeof meta> = () => (
  <VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={8} align='start'>
        {(['small', 'default'] as const).map(size => (
          <HStack key={size} gap={12} align='center'>
            <span className='sb-annotation w-96 text-right'>{size}</span>
            <NumericBadge size={size}>1</NumericBadge>
          </HStack>
        ))}
      </VStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Sizes />
    </div>
  </VStack>
);

/** Every supported Type × Color combination in Medium and Small, lab above and DS below. */
export const Types: StoryFn<typeof meta> = () => (
  <VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={8} align='start'>
        {combinations.map(({ type, color }) => (
          <HStack key={`${type}-${color}`} gap={12} align='center'>
            <span className='sb-annotation w-256 whitespace-nowrap text-right'>
              {type} / {color}
            </span>
            <div
              className={cn(
                'inline-flex items-center gap-12 p-8',
                color === 'neutral-alt' && 'bg-component-tooltip-bg',
              )}
            >
              <NumericBadge type={type} color={color} size='default'>
                1
              </NumericBadge>
              <NumericBadge type={type} color={color} size='small'>
                1
              </NumericBadge>
            </div>
          </HStack>
        ))}
      </VStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Types />
    </div>
  </VStack>
);

/** Numbers, short glyphs and icons at both heights, lab above and DS below. */
export const Content: StoryFn<typeof meta> = () => (
  <VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={16} align='start'>
        {(['default', 'small'] as const).map(size => (
          <HStack key={size} gap={12} align='center'>
            <span className='sb-annotation w-96 text-right'>{size}</span>
            <NumericBadge data-testid='numeric-badge' size={size}>
              1
            </NumericBadge>
            <NumericBadge data-testid='numeric-badge' size={size}>
              99
            </NumericBadge>
            <NumericBadge
              data-testid='numeric-badge'
              size={size}
              color='danger'
              aria-label='Needs attention'
            >
              !
            </NumericBadge>
            <NumericBadge data-testid='numeric-badge' size={size} color='info' aria-label='Unknown'>
              ?
            </NumericBadge>
            <NumericBadge
              data-testid='numeric-badge'
              size={size}
              color='success'
              aria-label='Completed'
            >
              <Check />
            </NumericBadge>
          </HStack>
        ))}
      </VStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Content />
    </div>
  </VStack>
);

/** Native buttons for every appearance; Tab, Enter and Space work. Lab above, DS below. */
export const Clickable: StoryFn<typeof meta> = () => {
  const [activations, setActivations] = useState(0);
  const handleClick = () => setActivations(count => count + 1);

  return (
    <VStack gap={32} align='start'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <VStack gap={12} align='start'>
          {combinations.map(({ type, color }) => (
            <HStack key={`${type}-${color}`} gap={12} align='center'>
              <span className='sb-annotation w-256 whitespace-nowrap text-right'>
                {type} / {color}
              </span>
              <div className={cn('p-8', color === 'neutral-alt' && 'bg-component-tooltip-bg')}>
                <NumericBadge asChild type={type} color={color} onClick={handleClick}>
                  <button type='button' aria-label={`${type} ${color}`}>
                    1
                  </button>
                </NumericBadge>
              </div>
            </HStack>
          ))}
          <output aria-label='Activations'>{activations}</output>
        </VStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <Ds.Clickable />
      </div>
    </VStack>
  );
};
