import type { FC, ReactNode } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DsStories from '../../../components/CodeSnippet/InlineCodeSnippet.stories';
import { VStack } from '../../../components/Stack';
import { InlineCodeSnippet } from './index';

const DESCRIPTION = [
  'The lab InlineCodeSnippet (the lab Copyable, so the behaviors copy and the lab Tooltip) above, today’s `InlineCodeSnippet` below, in the same state.',
  'Look and behavior are meant to be the same: a click copies and the tooltip says "Copied". The block `CodeSnippet` has no lab twin.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/InlineCodeSnippet',
  component: InlineCodeSnippet,
  parameters: { layout: 'centered', docs: { description: { component: DESCRIPTION } } },
} satisfies Meta<typeof InlineCodeSnippet>;

export default meta;

type Story = StoryFn<typeof meta>;

const Ds = DsStories as unknown as Record<
  'Default' | 'Sizes' | 'NonCopyable' | 'VariousContent',
  FC
>;
const label = 'text-xs text-text-secondary mb-8';

const side = (lab: ReactNode, ds: ReactNode) => (
  <VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      {lab}
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      {ds}
    </div>
  </VStack>
);

/** Click a snippet: it copies, and the tooltip says "Copied". */
export const Default: Story = () =>
  side(
    <VStack align='start'>
      <p className='text-xs text-text-primary'>
        Small text: Run{' '}
        <InlineCodeSnippet code='npm install @wads/ui' data-testid='inline-code-copyable' /> to
        install dependencies.
      </p>
      <p className='text-sm text-text-primary'>
        Medium text: Run <InlineCodeSnippet code='npm install @wads/ui' /> to install dependencies.
      </p>
      <p className='text-base text-text-primary'>
        Large text: Run <InlineCodeSnippet code='npm install @wads/ui' /> to install dependencies.
      </p>
    </VStack>,
    <Ds.Default />,
  );

export const Sizes: Story = () =>
  side(
    <VStack align='start' gap={16}>
      <VStack align='start' gap={4}>
        <span className='sb-annotation'>sm</span>
        <div className='text-xs text-text-primary'>
          To start creating an interface, run{' '}
          <InlineCodeSnippet code='npm install @wads/ui' size='sm' /> and then apply the
          following...
        </div>
      </VStack>
      <VStack align='start' gap={4}>
        <span className='sb-annotation'>md</span>
        <div className='text-sm text-text-primary'>
          To start creating an interface, run{' '}
          <InlineCodeSnippet code='npm install @wads/ui' size='md' /> and then apply the
          following...
        </div>
      </VStack>
      <VStack align='start' gap={4}>
        <span className='sb-annotation'>lg</span>
        <div className='text-base text-text-primary'>
          To start creating an interface, run{' '}
          <InlineCodeSnippet code='npm install @wads/ui' size='lg' /> and then apply the
          following...
        </div>
      </VStack>
    </VStack>,
    <Ds.Sizes />,
  );

export const NonCopyable: Story = () =>
  side(
    <p className='text-sm text-text-primary'>
      This code is not copyable:{' '}
      <InlineCodeSnippet
        code='npm install @wads/ui'
        copyable={false}
        data-testid='inline-code-non-copyable'
      />
    </p>,
    <Ds.NonCopyable />,
  );

export const VariousContent: Story = () =>
  side(
    <VStack align='start'>
      <InlineCodeSnippet code='npm install' />
      <InlineCodeSnippet code='curl -X POST https://api.wallarm.com' />
      <InlineCodeSnippet code='{"status": "ok"}' />
      <InlineCodeSnippet code='SELECT * FROM users WHERE id = 1' />
      <InlineCodeSnippet code="git commit -m 'feat: add feature'" />
    </VStack>,
    <Ds.VariousContent />,
  );
