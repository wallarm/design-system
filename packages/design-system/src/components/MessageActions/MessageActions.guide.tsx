// Do / Don't instances for the docs site (MessageActions.guide.md). Not stories and not published.
import { ThumbsDown, ThumbsUp } from '../../icons';
import { MessageAction } from './MessageAction';
import { MessageActions } from './MessageActions';
import { MessageTimestamp } from './MessageTimestamp';

export const PressedThumb = () => (
  <MessageActions visible>
    <MessageAction aria-label='Good response' aria-pressed>
      <ThumbsUp />
    </MessageAction>
    <MessageAction aria-label='Bad response' aria-pressed={false}>
      <ThumbsDown />
    </MessageAction>
    <MessageTimestamp dateTime='2026-10-21T09:42:00Z'>1m ago</MessageTimestamp>
  </MessageActions>
);

export const NoPressedThumb = () => (
  <MessageActions visible>
    <MessageAction aria-label='Good response'>
      <ThumbsUp />
    </MessageAction>
    <MessageAction aria-label='Bad response'>
      <ThumbsDown />
    </MessageAction>
    <MessageTimestamp dateTime='2026-10-21T09:42:00Z'>1m ago</MessageTimestamp>
  </MessageActions>
);
