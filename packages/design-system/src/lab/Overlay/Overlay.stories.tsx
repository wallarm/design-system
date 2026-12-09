import type { FC } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DsStories from '../../components/Overlay/Overlay.stories';
import { VStack } from '../../components/Stack';
import { Text } from '../../components/Text';
import { Overlay } from './index';

const DESCRIPTION = [
  'The lab Overlay above, the DS `Overlay` story below.',
  'The twin re-exports the DS scrim (a fixed `div`, no Ark and no behavior), so markup, classes and look are the same code.',
  'Each half is a painted-contained box, so its `fixed inset-0` scrim covers that box and not the whole canvas.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Overlay',
  component: Overlay,
  parameters: {
    layout: 'fullscreen',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof Overlay>;

export default meta;

// The DS stories, rendered as components next to the lab version.
const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary mb-8';
// `contain: paint` makes the box the containing block of the fixed scrim inside it.
const page = 'relative h-160 overflow-hidden p-24 [contain:paint]';
const TEXT =
  "Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum has been the industry's standard dummy text ever since the 1500s, when an unknown printer took a galley of type and scrambled it to make a type specimen book. It has survived not only five centuries, but also the leap into electronic typesetting, remaining essentially unchanged.";

/** The scrim over a page of text, lab above and DS below. */
export const Basic: StoryFn<typeof meta> = () => (
  <VStack gap={32} className='p-24'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className={page}>
        <Text>{TEXT}</Text>
        <Overlay data-testid='overlay' />
      </div>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className={page}>
        <Text>{TEXT}</Text>
        <Ds.Basic />
      </div>
    </div>
  </VStack>
);
