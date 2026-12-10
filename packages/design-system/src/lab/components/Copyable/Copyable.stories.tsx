import type { FC } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { Button } from '../../../components/Button';
import * as DsStories from '../../../components/Copyable/stories/ClickToCopy.stories';
import { VStack } from '../../../components/Stack';
import { Copyable, CopyableIcon, CopyableLabel } from './index';

const DESCRIPTION = [
  'The lab Copyable (the behaviors `useCopy` and the lab Tooltip) above, today’s `Copyable` below, in the same state.',
  'Look and behavior are meant to be the same: the icon turns to a check, the label to "Copied", and the tooltip says "Copied" for `resetDelay`.',
  'What differs: without a tooltip, a screen reader hears "Copied".',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Copyable',
  component: Copyable,
  subcomponents: { CopyableIcon, CopyableLabel },
  parameters: { layout: 'centered', docs: { description: { component: DESCRIPTION } } },
} satisfies Meta<typeof Copyable>;

export default meta;

type Story = StoryFn<typeof meta>;

const Ds = DsStories as unknown as Record<'IconButton' | 'LabelledButton', FC>;

const SAMPLE_TEXT = 'Hello, clipboard!';
const label = 'text-xs text-text-secondary mb-8';

/** Click the button: the icon turns to a check and the tooltip says "Copied" for two seconds. */
export const IconButton: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Copyable text={SAMPLE_TEXT} tooltip>
        <Button variant='ghost' color='neutral' size='small' aria-label='Copy' data-testid='copy'>
          <CopyableIcon />
        </Button>
      </Copyable>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.IconButton />
    </div>
  </VStack>
);

/** Click "Copy code": the label turns to "Copied" at the same width. */
export const LabelledButton: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack align='start' gap={16}>
        <Copyable text={SAMPLE_TEXT} tooltip>
          <Button variant='secondary' size='medium' data-testid='copy-code'>
            <CopyableIcon /> <CopyableLabel idle='Copy code' copied='Copied' />
          </Button>
        </Copyable>
        <Copyable text={SAMPLE_TEXT} tooltip>
          <Button variant='ghost' color='neutral' size='medium'>
            <CopyableIcon /> <CopyableLabel idle='Copy link' copied='Copied' />
          </Button>
        </Copyable>
      </VStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.LabelledButton />
    </div>
  </VStack>
);
