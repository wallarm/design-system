import { useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { VStack } from '../../../components/Stack';
import { Ellipsis, ThumbsDown, ThumbsUp } from '../../../icons';
import * as DS from '../../../index';
import { Copyable, CopyableIcon } from '../Copyable';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../DropdownMenu';
import { MessageAction, MessageActions, MessageTimestamp } from './index';

const DESCRIPTION = [
  'The lab MessageActions above, the DS `MessageActions` story below.',
  'The row and the timestamp are the DS files re-exported; `MessageAction` is the lab Button in a lab Tooltip, composed with the lab Copyable and DropdownMenu.',
  'The tooltip anchors to the button node, so a `DropdownMenuTrigger asChild` needs no Ark `ids`.',
  'What differs: the action carries the kernel `data-slot="button"`, not `message-action`.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/MessageActions',
  component: MessageActions,
  subcomponents: { MessageAction, MessageTimestamp },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof MessageActions>;

export default meta;

const label = 'text-xs text-text-secondary mb-8';
const ANSWER = 'Blocked 1,204 SQL injection attempts in the last 24 hours.';

/** Under a user message: the timestamp first, then Copy. Lab above, DS below. */
export const User: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <MessageActions data-testid='user-actions' visible>
        <MessageTimestamp dateTime='2026-10-21T09:41:00Z'>2m ago</MessageTimestamp>
        <Copyable text='Show me blocked attacks'>
          <MessageAction aria-label='Copy' data-testid='user-actions--copy'>
            <CopyableIcon />
          </MessageAction>
        </Copyable>
      </MessageActions>
    </div>
    {/* DS: User (from components/MessageActions/MessageActions.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.MessageActions data-testid='user-actions' visible>
        <DS.MessageTimestamp dateTime='2026-10-21T09:41:00Z'>2m ago</DS.MessageTimestamp>
        <DS.Copyable text='Show me blocked attacks'>
          <DS.MessageAction aria-label='Copy' data-testid='user-actions--copy'>
            <DS.CopyableIcon />
          </DS.MessageAction>
        </DS.Copyable>
      </DS.MessageActions>
    </div>
  </DS.VStack>
);

/** Under a Wally answer: Copy, thumbs, a more menu (its tooltip stays on the Ellipsis), the timestamp. */
export const Wally: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <MessageActions data-testid='wally-actions' visible>
        <Copyable text={ANSWER}>
          <MessageAction aria-label='Copy' data-testid='wally-actions--copy'>
            <CopyableIcon />
          </MessageAction>
        </Copyable>
        <MessageAction aria-label='Good response' data-testid='wally-actions--up'>
          <ThumbsUp />
        </MessageAction>
        <MessageAction aria-label='Bad response' data-testid='wally-actions--down'>
          <ThumbsDown />
        </MessageAction>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <MessageAction aria-label='More actions' data-testid='wally-actions--more'>
              <Ellipsis />
            </MessageAction>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem>Regenerate</DropdownMenuItem>
            <DropdownMenuItem>Report a problem</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <MessageTimestamp dateTime='2026-10-21T09:42:00Z'>1m ago</MessageTimestamp>
      </MessageActions>
    </div>
    {/* DS: Wally (from components/MessageActions/MessageActions.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.MessageActions data-testid='wally-actions' visible>
        <DS.Copyable text={ANSWER}>
          <DS.MessageAction aria-label='Copy' data-testid='wally-actions--copy'>
            <DS.CopyableIcon />
          </DS.MessageAction>
        </DS.Copyable>
        <DS.MessageAction aria-label='Good response' data-testid='wally-actions--up'>
          <ThumbsUp />
        </DS.MessageAction>
        <DS.MessageAction aria-label='Bad response' data-testid='wally-actions--down'>
          <ThumbsDown />
        </DS.MessageAction>
        <DS.DropdownMenu>
          <DS.DropdownMenuTrigger asChild>
            <DS.MessageAction aria-label='More actions' data-testid='wally-actions--more'>
              <Ellipsis />
            </DS.MessageAction>
          </DS.DropdownMenuTrigger>
          <DS.DropdownMenuContent>
            <DS.DropdownMenuItem>Regenerate</DS.DropdownMenuItem>
            <DS.DropdownMenuItem>Report a problem</DS.DropdownMenuItem>
          </DS.DropdownMenuContent>
        </DS.DropdownMenu>
        <DS.MessageTimestamp dateTime='2026-10-21T09:42:00Z'>1m ago</DS.MessageTimestamp>
      </DS.MessageActions>
    </div>
  </DS.VStack>
);

/** Default (transparent until its message is hovered or focused) versus `visible`. */
export const Visible: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='flex flex-col gap-16'>
        <div
          className='group/message flex flex-col items-start gap-4'
          data-testid='message-default'
        >
          <p className='text-sm text-text-primary'>Hover to reveal</p>
          <MessageActions data-testid='actions-default'>
            <Copyable text={ANSWER}>
              <MessageAction aria-label='Copy' data-testid='actions-default--copy'>
                <CopyableIcon />
              </MessageAction>
            </Copyable>
            <MessageTimestamp dateTime='2026-10-21T09:42:00Z'>1m ago</MessageTimestamp>
          </MessageActions>
        </div>
        <div
          className='group/message flex flex-col items-start gap-4'
          data-testid='message-visible'
        >
          <p className='text-sm text-text-primary'>visible</p>
          <MessageActions data-testid='actions-visible' visible>
            <Copyable text={ANSWER}>
              <MessageAction aria-label='Copy' data-testid='actions-visible--copy'>
                <CopyableIcon />
              </MessageAction>
            </Copyable>
            <MessageTimestamp dateTime='2026-10-21T09:42:00Z'>1m ago</MessageTimestamp>
          </MessageActions>
        </div>
      </div>
    </div>
    {/* DS: Visible (from components/MessageActions/MessageActions.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='flex flex-col gap-16'>
        <div
          className='group/message flex flex-col items-start gap-4'
          data-testid='message-default'
        >
          <p className='text-sm text-text-primary'>Hover to reveal</p>
          <DS.MessageActions data-testid='actions-default'>
            <DS.Copyable text={ANSWER}>
              <DS.MessageAction aria-label='Copy' data-testid='actions-default--copy'>
                <DS.CopyableIcon />
              </DS.MessageAction>
            </DS.Copyable>
            <DS.MessageTimestamp dateTime='2026-10-21T09:42:00Z'>1m ago</DS.MessageTimestamp>
          </DS.MessageActions>
        </div>
        <div
          className='group/message flex flex-col items-start gap-4'
          data-testid='message-visible'
        >
          <p className='text-sm text-text-primary'>visible</p>
          <DS.MessageActions data-testid='actions-visible' visible>
            <DS.Copyable text={ANSWER}>
              <DS.MessageAction aria-label='Copy' data-testid='actions-visible--copy'>
                <DS.CopyableIcon />
              </DS.MessageAction>
            </DS.Copyable>
            <DS.MessageTimestamp dateTime='2026-10-21T09:42:00Z'>1m ago</DS.MessageTimestamp>
          </DS.MessageActions>
        </div>
      </div>
    </div>
  </DS.VStack>
);

/** Thumbs feedback is a plain `aria-pressed` toggle. Click one to try it. */
export const PressedFeedback: StoryFn<typeof meta> = () => {
  const [feedback, setFeedback] = useState<'up' | 'down' | null>('up');

  const handleGoodClick = () => {
    setFeedback(current => (current === 'up' ? null : 'up'));
  };

  const handleBadClick = () => {
    setFeedback(current => (current === 'down' ? null : 'down'));
  };
  // DS: PressedFeedback (from components/MessageActions/MessageActions.stories.tsx)
  const [dsFeedback, setDsFeedback] = useState<'up' | 'down' | null>('up');
  const handleDsGoodClick = () => {
    setDsFeedback(current => (current === 'up' ? null : 'up'));
  };
  const handleDsBadClick = () => {
    setDsFeedback(current => (current === 'down' ? null : 'down'));
  };

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <MessageActions data-testid='feedback-actions' visible>
          <MessageAction
            aria-label='Good response'
            aria-pressed={feedback === 'up'}
            data-testid='feedback-up'
            onClick={handleGoodClick}
          >
            <ThumbsUp />
          </MessageAction>
          <MessageAction
            aria-label='Bad response'
            aria-pressed={feedback === 'down'}
            data-testid='feedback-down'
            onClick={handleBadClick}
          >
            <ThumbsDown />
          </MessageAction>
        </MessageActions>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.MessageActions data-testid='feedback-actions' visible>
          <DS.MessageAction
            aria-label='Good response'
            aria-pressed={dsFeedback === 'up'}
            data-testid='feedback-up'
            onClick={handleDsGoodClick}
          >
            <ThumbsUp />
          </DS.MessageAction>
          <DS.MessageAction
            aria-label='Bad response'
            aria-pressed={dsFeedback === 'down'}
            data-testid='feedback-down'
            onClick={handleDsBadClick}
          >
            <ThumbsDown />
          </DS.MessageAction>
        </DS.MessageActions>
      </div>
    </DS.VStack>
  );
};

/** `data-analytics-*` land on each action's real `<button>`, through Copyable and the menu trigger too. */
export const Analytics: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <MessageActions data-testid='analytics-actions' visible>
        <Copyable text={ANSWER}>
          <MessageAction
            aria-label='Copy'
            data-testid='analytics-actions--copy'
            data-analytics-id='WALLY_ANSWER_COPY'
          >
            <CopyableIcon />
          </MessageAction>
        </Copyable>
        <MessageAction
          aria-label='Good response'
          data-testid='analytics-actions--up'
          data-analytics-id='WALLY_ANSWER_FEEDBACK'
          data-analytics-props='{"rating":"up"}'
        >
          <ThumbsUp />
        </MessageAction>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <MessageAction
              aria-label='More actions'
              data-testid='analytics-actions--more'
              data-analytics-id='WALLY_ANSWER_MORE'
            >
              <Ellipsis />
            </MessageAction>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem>Regenerate</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </MessageActions>
    </div>
    {/* DS: Analytics (from components/MessageActions/MessageActions.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.MessageActions data-testid='analytics-actions' visible>
        <DS.Copyable text={ANSWER}>
          <DS.MessageAction
            aria-label='Copy'
            data-testid='analytics-actions--copy'
            data-analytics-id='WALLY_ANSWER_COPY'
          >
            <DS.CopyableIcon />
          </DS.MessageAction>
        </DS.Copyable>
        <DS.MessageAction
          aria-label='Good response'
          data-testid='analytics-actions--up'
          data-analytics-id='WALLY_ANSWER_FEEDBACK'
          data-analytics-props='{"rating":"up"}'
        >
          <ThumbsUp />
        </DS.MessageAction>
        <DS.DropdownMenu>
          <DS.DropdownMenuTrigger asChild>
            <DS.MessageAction
              aria-label='More actions'
              data-testid='analytics-actions--more'
              data-analytics-id='WALLY_ANSWER_MORE'
            >
              <Ellipsis />
            </DS.MessageAction>
          </DS.DropdownMenuTrigger>
          <DS.DropdownMenuContent>
            <DS.DropdownMenuItem>Regenerate</DS.DropdownMenuItem>
          </DS.DropdownMenuContent>
        </DS.DropdownMenu>
      </DS.MessageActions>
    </div>
  </DS.VStack>
);
