import type { FC } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { Heading } from '../../../components/Heading';
import * as DsStories from '../../../components/Separator/Separator.stories';
import { HStack, VStack } from '../../../components/Stack';
import { Text } from '../../../components/Text';
import { Separator } from './index';

const DESCRIPTION = [
  'The lab Separator (behaviors `separator` primitive) above, the DS `Separator` story below.',
  'Same markup, classes and ARIA: a `div` with `role="none"` by default (the twin passes the DS default `decorative` explicitly; the primitive’s is `false`), `role="separator"` + `aria-orientation` with `decorative={false}`, `data-orientation` always, and no `data-slot` of its own, so a consumer one (TimelineSeparator) lands.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Separator',
  component: Separator,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof Separator>;

export default meta;

// The DS stories, rendered as components next to the lab version.
const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary mb-8';

/** Both orientations, lab above and DS below. */
export const Basic: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack>
        <Heading>Separator examples</Heading>
        <Text>Wallarm Design System component library.</Text>
        <Separator spacing={16} data-testid='lab-horizontal' />
        <HStack gap={0}>
          <Text>Blog</Text>
          <Separator decorative orientation='vertical' spacing={16} />
          <Text>Docs</Text>
          <Separator decorative orientation='vertical' spacing={16} />
          <Text>Source</Text>
        </HStack>
      </VStack>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ds.Basic />
    </div>
  </VStack>
);
