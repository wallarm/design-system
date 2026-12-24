import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';

import { ApprovalCard } from '../ApprovalCard';
import { AssistantMessage } from '../AssistantMessage';
import { UserMessage } from '../UserMessage';
import { WallyAssistant } from '../WallyAssistant';
import type { ChatMessage } from '../WallyAssistant/model/model';

describe('chat entrance gates', () => {
  for (const Component of [UserMessage, AssistantMessage]) {
    it(`${Component.displayName} freezes live eligibility at mount`, () => {
      const { rerender } = render(<Component data-testid='message'>History</Component>);
      const node = screen.getByTestId('message');
      expect(node).not.toHaveAttribute('data-entered');
      rerender(
        <Component data-testid='message' live>
          Updated history
        </Component>,
      );
      expect(node).not.toHaveAttribute('data-entered');
      rerender(
        <Component key='new' data-testid='message' live>
          New arrival
        </Component>,
      );
      const live = screen.getByTestId('message');
      expect(live).toHaveAttribute('data-entered');
      rerender(
        <Component key='new' data-testid='message'>
          Streaming update
        </Component>,
      );
      expect(screen.getByTestId('message')).toBe(live);
      expect(live).toHaveAttribute('data-entered');
    });
  }

  it('animates appended rows, preserves the streaming row and suppresses restored rows', () => {
    const history: ChatMessage = {
      id: 'history',
      role: 'user',
      parts: [{ id: 't', type: 'text', text: 'History' }],
    };
    const reply: ChatMessage = {
      id: 'reply',
      role: 'assistant',
      parts: [{ id: 't', type: 'text', text: 'New' }],
    };
    const view = (messages: readonly ChatMessage[], thread = 'first') => (
      <WallyAssistant key={thread} data-testid='w' messages={messages} onSubmit={() => undefined} />
    );
    const { rerender } = render(view([history]));
    expect(screen.getByTestId('w--user-message-0')).not.toHaveAttribute('data-entered');
    rerender(view([history, reply]));
    const node = screen.getByTestId('w--assistant-message-1');
    expect(node).toHaveAttribute('data-entered');
    rerender(
      view([history, { ...reply, parts: [{ id: 't', type: 'text', text: 'New text appended' }] }]),
    );
    expect(screen.getByTestId('w--assistant-message-1')).toBe(node);
    rerender(view([history, reply], 'restored'));
    expect(screen.getByTestId('w--assistant-message-1')).not.toHaveAttribute('data-entered');
  });

  it('fades a newly resolved approval but renders restored decisions statically', () => {
    const { rerender } = render(
      <ApprovalCard data-testid='a' status='pending'>
        Pending
      </ApprovalCard>,
    );
    rerender(<ApprovalCard data-testid='a' status='approved' />);
    expect(screen.getByTestId('a--status')).toHaveClass('starting:opacity-0');
    rerender(<ApprovalCard key='restored' data-testid='a' status='approved' />);
    expect(screen.getByTestId('a--status')).not.toHaveClass('starting:opacity-0');
  });
});
