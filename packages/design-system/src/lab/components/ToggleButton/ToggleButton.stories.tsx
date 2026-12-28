import { useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { HStack, VStack } from '../../../components/Stack';
import { ChevronLeft, ChevronRight, WrapText } from '../../../icons';
import * as DS from '../../../index';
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

const label = 'text-xs text-text-secondary mb-8';

export const Basic: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <ToggleButton data-testid='toggle-button'>Toggle Me</ToggleButton>
    </div>
    {/* DS: Basic (from components/ToggleButton/ToggleButton.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.ToggleButton data-testid='toggle-button'>Toggle Me</DS.ToggleButton>
    </div>
  </DS.VStack>
);

export const VariantsAndColors: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: VariantsAndColors (from components/ToggleButton/ToggleButton.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack>
        <span className='sb-annotation'>Brand</span>
        <DS.HStack>
          <DS.ToggleButton variant='outline' color='brand'>
            Outline
          </DS.ToggleButton>
          <DS.ToggleButton variant='ghost' color='brand'>
            Ghost
          </DS.ToggleButton>
        </DS.HStack>
        <span className='sb-annotation'>Neutral</span>
        <DS.HStack>
          <DS.ToggleButton variant='outline' color='neutral'>
            Outline
          </DS.ToggleButton>
          <DS.ToggleButton variant='ghost' color='neutral'>
            Ghost
          </DS.ToggleButton>
        </DS.HStack>
      </DS.VStack>
    </div>
  </DS.VStack>
);

export const Sizes: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack align='center'>
        <ToggleButton size='small'>Small</ToggleButton>
        <ToggleButton size='medium'>Medium</ToggleButton>
        <ToggleButton size='large'>Large</ToggleButton>
      </HStack>
    </div>
    {/* DS: Sizes (from components/ToggleButton/ToggleButton.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack align='center'>
        <DS.ToggleButton size='small'>Small</DS.ToggleButton>
        <DS.ToggleButton size='medium'>Medium</DS.ToggleButton>
        <DS.ToggleButton size='large'>Large</DS.ToggleButton>
      </DS.HStack>
    </div>
  </DS.VStack>
);

export const Disabled: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Disabled (from components/ToggleButton/ToggleButton.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack>
        <DS.ToggleButton disabled>Disabled</DS.ToggleButton>
        <DS.ToggleButton disabled active>
          Disabled Active
        </DS.ToggleButton>
        <DS.ToggleButton disabled variant='ghost'>
          Ghost Disabled
        </DS.ToggleButton>
      </DS.HStack>
    </div>
  </DS.VStack>
);

/** Loading keeps the button focusable (`aria-disabled`, `aria-busy`); the DS one leaves the tab order. */
export const Loading: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Loading (from components/ToggleButton/ToggleButton.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack>
        <DS.ToggleButton loading>Loading</DS.ToggleButton>
        <DS.ToggleButton loading active>
          Loading Active
        </DS.ToggleButton>
        <DS.ToggleButton loading variant='ghost'>
          Ghost Loading
        </DS.ToggleButton>
      </DS.HStack>
    </div>
  </DS.VStack>
);

export const Icons: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Icons (from components/ToggleButton/ToggleButton.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack>
        <DS.ToggleButton>
          <ChevronLeft />
          Left icon
        </DS.ToggleButton>
        <DS.ToggleButton>
          Right icon
          <ChevronRight />
        </DS.ToggleButton>
        <DS.ToggleButton>
          <ChevronLeft />
          Both icons
          <ChevronRight />
        </DS.ToggleButton>
      </DS.HStack>
    </div>
  </DS.VStack>
);

export const IconOnly: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: IconOnly (from components/ToggleButton/ToggleButton.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack>
        <DS.ToggleButton aria-label='Toggle option 1'>
          <ChevronRight />
        </DS.ToggleButton>
        <DS.ToggleButton loading aria-label='Toggle option 2'>
          <ChevronRight />
        </DS.ToggleButton>
        <DS.ToggleButton disabled aria-label='Toggle option 3'>
          <ChevronRight />
        </DS.ToggleButton>
      </DS.HStack>
    </div>
  </DS.VStack>
);

export const Controlled: Story = () => {
  const [active, setActive] = useState(false);
  // DS: Controlled (from components/ToggleButton/ToggleButton.stories.tsx)
  const [dsActive, setDsActive] = useState<boolean>(false);
  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <ToggleButton aria-label='Toggle option 1' active={active} onToggle={setActive}>
          Controlled
        </ToggleButton>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.ToggleButton aria-label='Toggle option 1' active={dsActive} onToggle={setDsActive}>
          Controlled
        </DS.ToggleButton>
      </div>
    </DS.VStack>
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
