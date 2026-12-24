import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { HStack, VStack } from '../../../components/Stack';
import { Text } from '../../../components/Text';
import { Info } from '../../../icons';
import * as DS from '../../../index';
import { Button } from '../Button';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';
import { Kbd, KbdGroup } from './index';

const DESCRIPTION = [
  'The lab Kbd above, the DS `Kbd` story below.',
  'The twin is the DS `Kbd` and `KbdGroup`, re-exported: a `<kbd>` cap is display-only, with no role, keys or state for a behaviors primitive to own.',
  'In the tooltip story the lab half sits on the lab Tooltip and Button; the cap restyles itself from the Tooltip content’s classes, which the lab Tooltip shares.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Kbd',
  component: Kbd,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof Kbd>;

export default meta;

const label = 'text-xs text-text-secondary mb-8';

/** A single cap at the default size, lab above and DS below. */
export const Basic: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Kbd data-testid='kbd'>⌘</Kbd>
    </div>
    {/* DS: Basic (from components/Kbd/Kbd.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Kbd>⌘</DS.Kbd>
    </div>
  </DS.VStack>
);

/** Modifiers on their own above, a two-key chord with a plain-text `+` below. */
export const Group: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack>
        <KbdGroup data-testid='kbd-group'>
          <Kbd>⌘</Kbd>
          <Kbd>⇧</Kbd>
          <Kbd>⌥</Kbd>
          <Kbd>⌃</Kbd>
        </KbdGroup>

        <KbdGroup>
          <Kbd>Ctrl</Kbd>
          <Text>+</Text>
          <Kbd>B</Kbd>
        </KbdGroup>
      </VStack>
    </div>
    {/* DS: Group (from components/Kbd/Kbd.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack>
        <DS.KbdGroup>
          <DS.Kbd>⌘</DS.Kbd>
          <DS.Kbd>⇧</DS.Kbd>
          <DS.Kbd>⌥</DS.Kbd>
          <DS.Kbd>⌃</DS.Kbd>
        </DS.KbdGroup>
        <DS.KbdGroup>
          <DS.Kbd>Ctrl</DS.Kbd>
          <DS.Text>+</DS.Text>
          <DS.Kbd>B</DS.Kbd>
        </DS.KbdGroup>
      </DS.VStack>
    </div>
  </DS.VStack>
);

/** `small` beside `medium`. */
export const Sizes: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack>
        <Kbd size='small'>⌘</Kbd>
        <Kbd size='medium'>⌘</Kbd>
      </HStack>
    </div>
    {/* DS: Sizes (from components/Kbd/Kbd.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack>
        <DS.Kbd size='small'>⌘</DS.Kbd>
        <DS.Kbd size='medium'>⌘</DS.Kbd>
      </DS.HStack>
    </div>
  </DS.VStack>
);

/** Inside a Tooltip the cap takes the inverted surface: the lab Tooltip and Button above, the DS ones below. */
export const WithTooltip: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant='outline' color='neutral' data-testid='trigger'>
            <Info />
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          Add instance <Kbd>⌘</Kbd>
        </TooltipContent>
      </Tooltip>
    </div>
    {/* DS: WithTooltip (from components/Kbd/Kbd.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Tooltip>
        <DS.TooltipTrigger asChild>
          <DS.Button variant='outline' color='neutral'>
            <Info />
          </DS.Button>
        </DS.TooltipTrigger>
        <DS.TooltipContent>
          Add instance <DS.Kbd>⌘</DS.Kbd>
        </DS.TooltipContent>
      </DS.Tooltip>
    </div>
  </DS.VStack>
);
