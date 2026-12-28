import { type MouseEvent, useState } from 'react';

import {
  createSwipeActions,
  definePrimitive,
  type SwipeDraft,
  type SwipeOpen,
  type SwipeSide,
  slotProps,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import {
  buttonBaseRecipe,
  buttonRecipe,
  cardRecipe,
  cn,
  focusRingClasses,
} from '../../../../recipes';

// The primitive of the "createSwipeActions" page, as the page writes it: a list of messages, each
// with Mark read under its start and Flag and Delete under its end. A long swipe toward the end
// deletes at once.

interface InboxState {
  open: SwipeOpen | null;
  swiping: SwipeDraft | null;
}

interface InboxOptions {
  /** Runs a side's first action on a long swipe; returns whether it did. */
  onFullSwipe?: (key: string, side: SwipeSide) => boolean;
}

const inbox = definePrimitive({
  name: 'inbox',
  options: { onFullSwipe: 'callback' },
  state: (_options: InboxOptions): InboxState => ({ open: null, swiping: null }),
  api: ctx => ({
    swipe: createSwipeActions<InboxState>(ctx, {
      key: 'open',
      draft: 'swiping',
      onFullSwipe: (key, side) => ctx.options().onFullSwipe?.(key, side) ?? false,
    }),
  }),
  slots: {
    root: {},
    row: {
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, { props }) => ({
        tabIndex: 0,
        'data-open': state.open?.key === props.value ? state.open.side : undefined,
      }),
      on: {
        pointerdown: (event, { el, api, props }) => api.swipe.pointerdown(event, props.value, el),
        keydown: (event, { api, props }) => {
          api.swipe.keydown(event, props.value);
        },
      },
      bind: (el, { api, props }) => api.swipe.bindRow(el, props.value),
    },
    content: {
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, { api, props }) => api.swipe.contentAttrs(state, props.value),
      bind: (el, { api, props }) => api.swipe.bindContent(el, props.value),
    },
    actions: {
      props: slotProps<{ row: string; side: SwipeSide }>({ row: true, side: true }),
      attrs: (state, { api, props }) => api.swipe.actionsAttrs(state, props.row, props.side),
      bind: (el, { api, props }) => api.swipe.bindActions(el, props.row, props.side),
    },
  },
});

const Inbox = createParts(inbox, {
  root: 'ul',
  row: 'li',
  content: 'div',
  actions: 'div',
});

const meta = {
  title: 'Behaviors/Examples/Behaviors/Lists/createSwipeActions',
  component: Inbox.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof Inbox.Root>;

export default meta;

const list = cn(
  cardRecipe({ color: 'primary', interactive: false, disabled: false }),
  'block w-360 gap-0 overflow-hidden p-0',
);
const row = cn(
  'relative block overflow-hidden border-b border-border-primary-light last:border-b-0',
  'touch-pan-y outline-none select-none',
  focusRingClasses,
  'focus-visible:ring-inset',
);
// The content slides over the actions; `data-swiping` turns the transition off under a pointer.
const content = cn(
  'peer relative z-1 flex flex-col gap-2 bg-bg-surface-1 px-16 py-12',
  'translate-x-[var(--swipe-x,0px)] transition-transform duration-200 data-swiping:transition-none',
);
const subject = 'text-sm font-medium text-text-primary';
const preview = 'truncate text-xs text-text-secondary';
// Only the side the content uncovers shows, so the other side's buttons never peek through.
const actions = cn(
  'invisible absolute inset-y-0 flex items-center gap-4 px-8',
  'data-[side=end]:end-0 data-[side=start]:start-0',
  'peer-data-[swipe=end]:data-[side=end]:visible peer-data-[swipe=start]:data-[side=start]:visible',
);
const action = cn(
  buttonBaseRecipe({ size: 'small', iconOnly: false, hasNonTextEnd: false, fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const danger = cn(
  buttonBaseRecipe({ size: 'small', iconOnly: false, hasNonTextEnd: false, fullWidth: false }),
  buttonRecipe({ variant: 'primary', color: 'destructive' }),
);
const note = 'mt-8 text-xs text-text-secondary';

interface Message {
  id: string;
  subject: string;
  preview: string;
}

const MESSAGES: Message[] = [
  { id: 'deploy', subject: 'Deploy finished', preview: 'Node 3 is serving the new rules.' },
  { id: 'attack', subject: 'Attack blocked', preview: 'SQL injection from 203.0.113.7.' },
  { id: 'digest', subject: 'Weekly digest', preview: 'Hits went down 12 % this week.' },
];

/** Drag a message left past half of its buttons: it stays open on Flag and Delete. Drag it right for Mark read. Drag Weekly digest far left and let go: it's deleted at once. Focus a message and press Left Arrow: its buttons open and Flag takes focus; Right Arrow moves on, Escape closes them. */
export const Basic: StoryFn<typeof meta> = () => {
  const [messages, setMessages] = useState(MESSAGES);
  const [log, setLog] = useState('');
  const remove = (id: string) => {
    setMessages(current => current.filter(message => message.id !== id));
    setLog(`Deleted: ${id}`);
  };
  const handleFullSwipe = (key: string, side: SwipeSide) => {
    if (side !== 'end') return false;
    remove(key);
    return true;
  };
  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    const button = event.target instanceof Element ? event.target.closest('button') : null;
    const id = button?.closest('li')?.dataset.id;
    if (!button || !id) return;
    if (button.dataset.action === 'delete') remove(id);
    else setLog(`${button.textContent}: ${id}`);
  };
  return (
    <div data-testid='swipe-actions-inbox'>
      <Inbox.Root aria-label='Messages' className={list} onFullSwipe={handleFullSwipe}>
        {messages.map(message => (
          <Inbox.Row key={message.id} value={message.id} data-id={message.id} className={row}>
            <Inbox.Content value={message.id} className={content}>
              <span className={subject}>{message.subject}</span>
              <span className={preview}>{message.preview}</span>
            </Inbox.Content>
            <Inbox.Actions row={message.id} side='start' className={actions} onClick={handleClick}>
              <button type='button' className={action}>
                Mark read
              </button>
            </Inbox.Actions>
            <Inbox.Actions row={message.id} side='end' className={actions} onClick={handleClick}>
              <button type='button' className={action}>
                Flag
              </button>
              <button type='button' data-action='delete' className={danger}>
                Delete
              </button>
            </Inbox.Actions>
          </Inbox.Row>
        ))}
      </Inbox.Root>
      <p className={note} aria-live='polite'>
        {log || 'Swipe a message.'}
      </p>
    </div>
  );
};
