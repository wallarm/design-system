import { useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { FeedbackPulse as DsFeedbackPulse } from '../../../components/FeedbackPulse';
import { HStack } from '../../../components/Stack';
import { Button } from '../Button';
import { FeedbackPulse } from './index';

const DESCRIPTION = [
  'The lab FeedbackPulse (behaviors `rating` scale, a non-modal layer, the toast countdown) and today’s DS one, opened one at a time: both pin to the same corner.',
  'Same API and look; differences: Left and Right on a score swap right to left, and the keys land on the focused radio.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/FeedbackPulse',
  component: FeedbackPulse,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof FeedbackPulse>;

export default meta;

type Story = StoryFn<typeof meta>;

const noop = () => undefined;

/** The whole flow, lab or DS: question, score, comment, confirmation, auto-dismiss. */
export const Playground: Story = () => {
  const [which, setWhich] = useState<'lab' | 'ds' | null>('lab');
  const close = () => setWhich(null);
  const showLab = () => setWhich('lab');
  const showDs = () => setWhich('ds');
  return (
    <HStack>
      <Button variant='outline' color='neutral' onClick={showLab}>
        Show FeedbackPulse
      </Button>
      <span data-testid='ds'>
        <Button variant='outline' color='neutral' onClick={showDs}>
          Show DS FeedbackPulse
        </Button>
      </span>
      <FeedbackPulse
        open={which === 'lab'}
        onOpenChange={close}
        onSubmit={noop}
        data-testid='feedback-pulse'
      />
      <DsFeedbackPulse open={which === 'ds'} onOpenChange={close} onSubmit={noop} />
    </HStack>
  );
};

/** The rating phase, pinned open. */
export const Rating: Story = () => (
  <div style={{ minHeight: '100vh' }}>
    <FeedbackPulse open onOpenChange={noop} onSubmit={noop} data-testid='feedback-pulse' />
  </div>
);
Rating.tags = ['!autodocs'];
