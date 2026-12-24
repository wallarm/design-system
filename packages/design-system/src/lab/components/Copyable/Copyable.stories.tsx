import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Button } from '../../../components/Button';
import { VStack } from '../../../components/Stack';
import * as DS from '../../../index';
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
const SAMPLE_TEXT = 'Hello, clipboard!';
const label = 'text-xs text-text-secondary mb-8';

/** Click the button: the icon turns to a check and the tooltip says "Copied" for two seconds. */
export const IconButton: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Copyable text={SAMPLE_TEXT} tooltip>
        <Button variant='ghost' color='neutral' size='small' aria-label='Copy' data-testid='copy'>
          <CopyableIcon />
        </Button>
      </Copyable>
    </div>
    {/* DS: IconButton (from components/Copyable/stories/ClickToCopy.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Copyable text={SAMPLE_TEXT} tooltip>
        <DS.Button variant='ghost' color='neutral' size='small' aria-label='Copy'>
          <DS.CopyableIcon />
        </DS.Button>
      </DS.Copyable>
    </div>
  </DS.VStack>
);

/** Click "Copy code": the label turns to "Copied" at the same width. */
export const LabelledButton: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: LabelledButton (from components/Copyable/stories/ClickToCopy.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack align='start' gap={16}>
        <DS.Copyable text={SAMPLE_TEXT} tooltip>
          <DS.Button variant='secondary' size='medium'>
            <DS.CopyableIcon /> <DS.CopyableLabel idle='Copy code' copied='Copied' />
          </DS.Button>
        </DS.Copyable>
        <DS.Copyable text={SAMPLE_TEXT} tooltip>
          <DS.Button variant='ghost' color='neutral' size='medium'>
            <DS.CopyableIcon /> <DS.CopyableLabel idle='Copy link' copied='Copied' />
          </DS.Button>
        </DS.Copyable>
      </DS.VStack>
    </div>
  </DS.VStack>
);
