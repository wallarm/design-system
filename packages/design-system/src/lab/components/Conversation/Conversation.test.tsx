import { afterEach, beforeEach, describe, expect, it } from '@rstest/core';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import * as DsChat from '../../../components/Chat';
import * as DsIndex from '../../../components/Conversation';
import { lookParity } from '../../testing/lookParity';
import * as LabChat from '../Chat';
import * as LabIndex from './index';

// The button renders only when scrolled up: a log taller than its viewport, read at scrollTop 300.
let scrollTop = 0;
beforeEach(() => {
  scrollTop = 0;
  Object.defineProperty(HTMLElement.prototype, 'scrollHeight', { configurable: true, value: 1000 });
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, value: 200 });
});
afterEach(() => {
  Reflect.deleteProperty(HTMLElement.prototype, 'scrollHeight');
  Reflect.deleteProperty(HTMLElement.prototype, 'clientHeight');
});

const scrollUp = async () => {
  const log = screen.getByTestId('chat--body');
  Object.defineProperty(log, 'scrollTop', {
    configurable: true,
    get: () => scrollTop,
    set: () => {
      // Ignore programmatic scrolling in this test double.
    },
  });
  scrollTop = 300;
  fireEvent.scroll(log);
  await screen.findByTestId('chat--scroll-button');
};

// The lab Button's kernel owns the button's data-slot (`button`), see ConversationScrollButton.tsx.
// As in lab/components/Button's parity: `data-disabled` / `aria-disabled` and their recipe tokens are lab-only.
const base = {
  aliases: { 'conversation-scroll-button': 'button' },
  ignoreAttrs: { button: ['data-disabled', 'aria-disabled'] },
  labOnlyClasses: {
    button: (el: Element) =>
      [...el.classList].filter(token => /^(aria|data)-disabled:/.test(token)).join(' '),
  },
};

const tree = (C: typeof LabChat | typeof DsChat, I: typeof LabIndex | typeof DsIndex) => (
  <C.Chat data-testid='chat'>
    <C.ChatHeader>
      <C.ChatHeaderTitle />
    </C.ChatHeader>
    <I.Conversation>
      <I.ConversationContent>
        <p>History</p>
      </I.ConversationContent>
      <I.ConversationScrollButton />
    </I.Conversation>
  </C.Chat>
);

describe('look parity with components/Conversation', () => {
  it('a log scrolled up, with the scroll button', async () => {
    expect(
      await lookParity(tree(LabChat, LabIndex), tree(DsChat, DsIndex), {
        ...base,
        prepare: scrollUp,
      }),
    ).toBe('');
  });

  it('the scroll button tooltip on hover', async () => {
    const prepare = async () => {
      await scrollUp();
      await userEvent.hover(screen.getByTestId('chat--scroll-button'));
      await screen.findByRole('tooltip');
    };
    expect(
      await lookParity(tree(LabChat, LabIndex), tree(DsChat, DsIndex), { ...base, prepare }),
    ).toBe('');
  });

  it('the empty state', async () => {
    const empty = (I: typeof LabIndex | typeof DsIndex) => (
      <I.Conversation data-testid='conv'>
        <I.ConversationContent>
          <I.ConversationEmptyState />
        </I.ConversationContent>
        <I.ConversationScrollButton />
      </I.Conversation>
    );
    expect(await lookParity(empty(LabIndex), empty(DsIndex))).toBe('');
  });
});

describe('Public API', () => {
  it('exports what the DS exports; every part but the scroll button is the DS one', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    const lab = new Map<string, unknown>(Object.entries(LabIndex));
    for (const [name, part] of Object.entries(DsIndex)) {
      if (name !== 'ConversationScrollButton') expect(lab.get(name)).toBe(part);
    }
    expect(LabIndex.ConversationScrollButton).not.toBe(DsIndex.ConversationScrollButton);
  });
});

describe('ConversationScrollButton on the lab Tooltip', () => {
  it('keeps a consumer id on the button and still anchors the tooltip', async () => {
    render(
      <LabChat.Chat data-testid='chat'>
        <LabIndex.Conversation>
          <LabIndex.ConversationContent />
          <LabIndex.ConversationScrollButton id='latest' />
        </LabIndex.Conversation>
      </LabChat.Chat>,
    );
    await scrollUp();
    const button = screen.getByTestId('chat--scroll-button');
    expect(button).toHaveAttribute('id', 'latest');
    await userEvent.hover(button);
    const tooltip = await screen.findByRole('tooltip');
    expect(tooltip).toHaveTextContent('Scroll to latest message');
    expect(button).toHaveAttribute('aria-describedby', tooltip.id);
  });
});
