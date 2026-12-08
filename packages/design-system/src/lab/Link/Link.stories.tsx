import type { FC } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DsStories from '../../components/Link/Link.stories';
import { VStack } from '../../components/Stack';
import { Link } from './index';

const DESCRIPTION = [
  'The lab Link (behaviors `button` primitive on its `<a>`, `ButtonRoot asChild`) above, the DS `Link` story below.',
  'Same classes and markup. A disabled link is `aria-disabled` with `tabindex="-1"` as in the DS, and its press is now prevented, so it no longer navigates.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Link',
  component: Link,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof Link>;

export default meta;

const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary mb-8';

/** Every type, then a disabled link, lab above and DS below. */
export const Types: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack>
        <Link href='#' data-testid='link'>
          Default
        </Link>
        <Link href='#' type='alt'>
          Alt
        </Link>
        <Link href='#' type='muted'>
          Muted
        </Link>
        <Link href='#' type='table'>
          Table
        </Link>
        <Link href='#' disabled>
          Disabled
        </Link>
      </VStack>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ds.Types />
    </div>
  </VStack>
);
