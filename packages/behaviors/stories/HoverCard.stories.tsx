import { type ChangeEvent, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type { ChangeDetails, HoverCardReason } from '@wallarm-org/behaviors';
import {
  HoverCardContent,
  HoverCardPositioner,
  HoverCardRoot,
  HoverCardTrigger,
  Portal,
} from '@wallarm-org/behaviors/react';

const meta = {
  title: 'Behaviors/Primitives/HoverCard',
  component: HoverCardRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof HoverCardRoot>;

export default meta;

/** Rest the pointer on Jane Cooper: the card opens after 600ms and stays while you move onto it. Leave both and it closes 300ms later. Tab to the link to open it from the keyboard; Escape closes it. */
export const Basic: StoryFn<typeof meta> = () => (
  <HoverCardRoot data-testid='hover-card'>
    <HoverCardTrigger asChild>
      <a href='#jane'>Jane Cooper</a>
    </HoverCardTrigger>
    <Portal>
      <HoverCardPositioner>
        <HoverCardContent>
          <strong>Jane Cooper</strong>
          <span>jane.cooper@example.com</span>
          <hr />
          <dl>
            <dt>Role</dt>
            <dd>Security engineer</dd>
            <dt>Last seen</dt>
            <dd>5 minutes ago</dd>
          </dl>
        </HoverCardContent>
      </HoverCardPositioner>
    </Portal>
  </HoverCardRoot>
);

/** `openDelay={100}` and `closeDelay={1000}`: rest on Jane Cooper and the card opens almost at once. Leave it and it stays a full second, time to reach it from afar. */
export const Delays: StoryFn<typeof meta> = () => (
  <HoverCardRoot data-testid='hover-card' openDelay={100} closeDelay={1000}>
    <HoverCardTrigger asChild>
      <a href='#jane'>Jane Cooper</a>
    </HoverCardTrigger>
    <Portal>
      <HoverCardPositioner>
        <HoverCardContent>
          <strong>Jane Cooper</strong>
          <span>Opens after 100ms, closes after 1000ms.</span>
        </HoverCardContent>
      </HoverCardPositioner>
    </Portal>
  </HoverCardRoot>
);

/** The page owns `open` and prints the last reason, `none` at first. Rest on Jane Cooper: it reads `trigger-hover`. Press Escape: `escape-key`. Click Show card: the page opens it and the reason reads `page`. Click outside to close it: `outside-press`. */
export const Controlled: StoryFn<typeof meta> = () => {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<HoverCardReason | 'page' | 'none'>('none');

  const handleOpenChange = (next: boolean, details: ChangeDetails<HoverCardReason>) => {
    setOpen(next);
    setReason(details.reason);
  };
  const handleShow = () => {
    setOpen(true);
    setReason('page');
  };

  return (
    <>
      <p data-testid='hover-card-state'>
        Open: {String(open)}, reason: {reason}
      </p>
      <div>
        <HoverCardRoot data-testid='hover-card' open={open} onOpenChange={handleOpenChange}>
          <HoverCardTrigger asChild>
            <a href='#jane'>Jane Cooper</a>
          </HoverCardTrigger>
          <Portal>
            <HoverCardPositioner>
              <HoverCardContent>
                <strong>Jane Cooper</strong>
                <span>Security engineer</span>
              </HoverCardContent>
            </HoverCardPositioner>
          </Portal>
        </HoverCardRoot>
        <button type='button' onClick={handleShow}>
          Show card
        </button>
      </div>
    </>
  );
};

/** `tab='flow'`: Tab to Jane Cooper, wait for the card, then press Tab: focus moves into the card to Message. Tab again goes on to After on the page and closes the card. With the default `'native'`, focus never enters the card. */
export const FlowTab: StoryFn<typeof meta> = () => (
  <div>
    <HoverCardRoot data-testid='hover-card' tab='flow'>
      <HoverCardTrigger asChild>
        <a href='#jane'>Jane Cooper</a>
      </HoverCardTrigger>
      <Portal>
        <HoverCardPositioner>
          <HoverCardContent>
            <strong>Jane Cooper</strong>
            <div>
              <button type='button'>Message</button>
            </div>
          </HoverCardContent>
        </HoverCardPositioner>
      </Portal>
    </HoverCardRoot>
    <button type='button'>After</button>
  </div>
);

const PEOPLE = [
  { id: 'jane', name: 'Jane Cooper', role: 'Security engineer' },
  { id: 'wade', name: 'Wade Warren', role: 'Analyst' },
  { id: 'esther', name: 'Esther Howard', role: 'Admin' },
];
type Person = (typeof PEOPLE)[number];

/** One card for many links: each trigger has a `value` and a `payload`, and the card shows the person it is open for. Rest on Jane Cooper, then move to Wade Warren: the card moves there at once, through `onPayloadChange`. */
export const SharedTriggers: StoryFn<typeof meta> = () => {
  const [person, setPerson] = useState<Person | undefined>();

  const handlePayloadChange = (payload: unknown) => setPerson(payload as Person);

  return (
    <HoverCardRoot data-testid='hover-card' onPayloadChange={handlePayloadChange}>
      <div>
        {PEOPLE.map(entry => (
          <HoverCardTrigger key={entry.id} value={entry.id} payload={entry} asChild>
            <a href={`#${entry.id}`}>{entry.name}</a>
          </HoverCardTrigger>
        ))}
      </div>
      <Portal>
        <HoverCardPositioner>
          <HoverCardContent>
            <strong>{person?.name}</strong>
            <span>{person?.role}</span>
          </HoverCardContent>
        </HoverCardPositioner>
      </Portal>
    </HoverCardRoot>
  );
};

/** Check Disabled: resting on Jane Cooper opens nothing, and an open card closes with the reason `disabled`. The link still works. */
export const Disabled: StoryFn<typeof meta> = () => {
  const [disabled, setDisabled] = useState(true);

  const handleDisabledChange = (event: ChangeEvent<HTMLInputElement>) =>
    setDisabled(event.target.checked);

  return (
    <>
      <label>
        <input
          type='checkbox'
          checked={disabled}
          onChange={handleDisabledChange}
          data-testid='hover-card-disabled'
        />
        Disabled
      </label>
      <HoverCardRoot data-testid='hover-card' disabled={disabled}>
        <HoverCardTrigger asChild>
          <a href='#jane'>Jane Cooper</a>
        </HoverCardTrigger>
        <Portal>
          <HoverCardPositioner>
            <HoverCardContent>
              <strong>Jane Cooper</strong>
              <span>Security engineer</span>
            </HoverCardContent>
          </HoverCardPositioner>
        </Portal>
      </HoverCardRoot>
    </>
  );
};
