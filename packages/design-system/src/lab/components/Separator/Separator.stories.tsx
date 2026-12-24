import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Heading } from '../../../components/Heading';
import { HStack, VStack } from '../../../components/Stack';
import { Text } from '../../../components/Text';
import * as DS from '../../../index';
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

const label = 'text-xs text-text-secondary mb-8';

/** Both orientations, lab above and DS below. */
export const Basic: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Basic (from components/Separator/Separator.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack>
        <DS.Heading>Separator examples</DS.Heading>
        <DS.Text>Wallarm Design System component library.</DS.Text>
        <DS.Separator spacing={16} />
        <DS.HStack gap={0}>
          <DS.Text>Blog</DS.Text>
          <DS.Separator decorative orientation='vertical' spacing={16} />
          <DS.Text>Docs</DS.Text>
          <DS.Separator decorative orientation='vertical' spacing={16} />
          <DS.Text>Source</DS.Text>
        </DS.HStack>
      </DS.VStack>
    </div>
  </DS.VStack>
);
