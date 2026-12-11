import type { ReactNode } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DSCodeSnippet from '../../../components/CodeSnippet';
import { VStack } from '../../../components/Stack';
import * as DS from '../../../index';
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
export const Default: Story = () => {
  // DS: Default (from components/CodeSnippet/InlineCodeSnippet.stories.tsx)

  return side(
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
    <DS.VStack align='start'>
      <p className='text-xs text-text-primary'>
        Small text: Run{' '}
        <DSCodeSnippet.InlineCodeSnippet
          code='npm install @wads/ui'
          data-testid='inline-code-copyable'
        />{' '}
        to install dependencies.
      </p>
      <p className='text-sm text-text-primary'>
        Medium text: Run <DSCodeSnippet.InlineCodeSnippet code='npm install @wads/ui' /> to install
        dependencies.
      </p>
      <p className='text-base text-text-primary'>
        Large text: Run <DSCodeSnippet.InlineCodeSnippet code='npm install @wads/ui' /> to install
        dependencies.
      </p>
    </DS.VStack>,
  );
};

export const Sizes: Story = () => {
  // DS: Sizes (from components/CodeSnippet/InlineCodeSnippet.stories.tsx)

  return side(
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
    <DS.VStack align='start' gap={16}>
      <DS.VStack align='start' gap={4}>
        <span className='sb-annotation'>sm</span>
        <div className='text-xs text-text-primary'>
          To start creating an interface, run{' '}
          <DSCodeSnippet.InlineCodeSnippet code='npm install @wads/ui' size='sm' /> and then apply
          the following...
        </div>
      </DS.VStack>
      <DS.VStack align='start' gap={4}>
        <span className='sb-annotation'>md</span>
        <div className='text-sm text-text-primary'>
          To start creating an interface, run{' '}
          <DSCodeSnippet.InlineCodeSnippet code='npm install @wads/ui' size='md' /> and then apply
          the following...
        </div>
      </DS.VStack>
      <DS.VStack align='start' gap={4}>
        <span className='sb-annotation'>lg</span>
        <div className='text-base text-text-primary'>
          To start creating an interface, run{' '}
          <DSCodeSnippet.InlineCodeSnippet code='npm install @wads/ui' size='lg' /> and then apply
          the following...
        </div>
      </DS.VStack>
    </DS.VStack>,
  );
};

export const NonCopyable: Story = () => {
  // DS: NonCopyable (from components/CodeSnippet/InlineCodeSnippet.stories.tsx)

  return side(
    <p className='text-sm text-text-primary'>
      This code is not copyable:{' '}
      <InlineCodeSnippet
        code='npm install @wads/ui'
        copyable={false}
        data-testid='inline-code-non-copyable'
      />
    </p>,
    <p className='text-sm text-text-primary'>
      This code is not copyable:{' '}
      <DSCodeSnippet.InlineCodeSnippet
        code='npm install @wads/ui'
        copyable={false}
        data-testid='inline-code-non-copyable'
      />
    </p>,
  );
};

export const VariousContent: Story = () => {
  // DS: VariousContent (from components/CodeSnippet/InlineCodeSnippet.stories.tsx)

  return side(
    <VStack align='start'>
      <InlineCodeSnippet code='npm install' />
      <InlineCodeSnippet code='curl -X POST https://api.wallarm.com' />
      <InlineCodeSnippet code='{"status": "ok"}' />
      <InlineCodeSnippet code='SELECT * FROM users WHERE id = 1' />
      <InlineCodeSnippet code="git commit -m 'feat: add feature'" />
    </VStack>,
    <DS.VStack align='start'>
      <DSCodeSnippet.InlineCodeSnippet code='npm install' />
      <DSCodeSnippet.InlineCodeSnippet code='curl -X POST https://api.wallarm.com' />
      <DSCodeSnippet.InlineCodeSnippet code='{"status": "ok"}' />
      <DSCodeSnippet.InlineCodeSnippet code='SELECT * FROM users WHERE id = 1' />
      <DSCodeSnippet.InlineCodeSnippet code="git commit -m 'feat: add feature'" />
    </DS.VStack>,
  );
};
