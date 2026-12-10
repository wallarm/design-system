import { type FC, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { HStack, VStack } from '../../../components/Stack';
import * as ArkStories from '../../../components/ToggleButton/ToggleButton.stories';
import { ChevronLeft, ChevronRight, WrapText } from '../../../icons';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';
import { ToggleButton } from './index';

const DESCRIPTION = [
  'The lab ToggleButton (behaviors `toggle` primitive) above, today’s DS `ToggleButton` story below, in the same state.',
  'Same API and look; differences: a native `<button type="button">` with `aria-pressed` and `data-pressed` (the DS one has neither and submits a form), `loading` stays focusable with `aria-busy`, and a consumer `className` is merged.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/ToggleButton',
  component: ToggleButton,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof ToggleButton>;

export default meta;

type Story = StoryFn<typeof meta>;

// The DS stories, rendered as components next to the lab version.
const Ark = ArkStories as unknown as Record<Exclude<keyof typeof ArkStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary mb-8';

export const Basic: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <ToggleButton data-testid='toggle-button'>Toggle Me</ToggleButton>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ark.Basic />
    </div>
  </VStack>
);

export const VariantsAndColors: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack>
        <span className='sb-annotation'>Brand</span>
        <HStack>
          <ToggleButton variant='outline' color='brand'>
            Outline
          </ToggleButton>
          <ToggleButton variant='ghost' color='brand'>
            Ghost
          </ToggleButton>
        </HStack>
        <span className='sb-annotation'>Neutral</span>
        <HStack>
          <ToggleButton variant='outline' color='neutral'>
            Outline
          </ToggleButton>
          <ToggleButton variant='ghost' color='neutral'>
            Ghost
          </ToggleButton>
        </HStack>
      </VStack>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ark.VariantsAndColors />
    </div>
  </VStack>
);

export const Sizes: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack align='center'>
        <ToggleButton size='small'>Small</ToggleButton>
        <ToggleButton size='medium'>Medium</ToggleButton>
        <ToggleButton size='large'>Large</ToggleButton>
      </HStack>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ark.Sizes />
    </div>
  </VStack>
);

export const Disabled: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack>
        <ToggleButton disabled>Disabled</ToggleButton>
        <ToggleButton disabled active>
          Disabled Active
        </ToggleButton>
        <ToggleButton disabled variant='ghost'>
          Ghost Disabled
        </ToggleButton>
      </HStack>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ark.Disabled />
    </div>
  </VStack>
);

/** Loading keeps the button focusable (`aria-disabled`, `aria-busy`); the DS one leaves the tab order. */
export const Loading: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack>
        <ToggleButton loading>Loading</ToggleButton>
        <ToggleButton loading active>
          Loading Active
        </ToggleButton>
        <ToggleButton loading variant='ghost'>
          Ghost Loading
        </ToggleButton>
      </HStack>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ark.Loading />
    </div>
  </VStack>
);

export const Icons: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack>
        <ToggleButton>
          <ChevronLeft />
          Left icon
        </ToggleButton>
        <ToggleButton>
          Right icon
          <ChevronRight />
        </ToggleButton>
        <ToggleButton>
          <ChevronLeft />
          Both icons
          <ChevronRight />
        </ToggleButton>
      </HStack>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ark.Icons />
    </div>
  </VStack>
);

export const IconOnly: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack>
        <ToggleButton aria-label='Toggle option 1'>
          <ChevronRight />
        </ToggleButton>
        <ToggleButton loading aria-label='Toggle option 2'>
          <ChevronRight />
        </ToggleButton>
        <ToggleButton disabled aria-label='Toggle option 3'>
          <ChevronRight />
        </ToggleButton>
      </HStack>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ark.IconOnly />
    </div>
  </VStack>
);

export const Controlled: Story = () => {
  const [active, setActive] = useState(false);
  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <ToggleButton aria-label='Toggle option 1' active={active} onToggle={setActive}>
          Controlled
        </ToggleButton>
      </div>
      <div data-testid='ark'>
        <p className={label}>DS</p>
        <Ark.Controlled />
      </div>
    </VStack>
  );
};

/**
 * CodeSnippetWrapButton's shape: an icon-only ghost toggle under `TooltipTrigger asChild`. The
 * button keeps `aria-pressed` and gets the tooltip's `aria-describedby`; the tooltip's text follows
 * the pressed state.
 */
export const UnderTooltip: Story = () => {
  const [wrap, setWrap] = useState(false);
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <ToggleButton
          variant='ghost'
          color='neutral'
          size='small'
          active={wrap}
          onToggle={setWrap}
          aria-label='Toggle line wrapping'
          data-testid='wrap-button'
        >
          <WrapText />
        </ToggleButton>
      </TooltipTrigger>
      <TooltipContent>{wrap ? 'Unwrap lines' : 'Wrap lines'}</TooltipContent>
    </Tooltip>
  );
};
