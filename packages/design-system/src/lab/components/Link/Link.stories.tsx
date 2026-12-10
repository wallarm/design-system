import type { FC } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DsStories from '../../../components/Link/Link.stories';
import { VStack } from '../../../components/Stack';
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

/** `default`, `alt` and `muted`, lab above and DS below. */
export const Types: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack>
        <Link href='#' type='default' data-testid='link'>
          Link
        </Link>
        <Link href='#' type='alt'>
          Link
        </Link>
        <Link href='#' type='muted'>
          Link
        </Link>
      </VStack>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ds.Types />
    </div>
  </VStack>
);

/** The master-cell `table` type and a disabled link (lab only: its press is prevented, `link-api` #1). */
export const TableAndDisabled: StoryFn<typeof meta> = () => (
  <VStack>
    <Link href='#' type='table'>
      Table
    </Link>
    <Link href='#' disabled>
      Disabled
    </Link>
  </VStack>
);
