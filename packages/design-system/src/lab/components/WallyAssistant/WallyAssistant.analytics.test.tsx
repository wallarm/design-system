// components/WallyAssistant/WallyAssistant.analytics.test.tsx on the lab twin: only the import lines change,
// and the copyText module mock becomes a clipboard stub (as in MessageActions.ds.test.tsx);
// a permission row's attributes are read off its switch `--input` (chat-permissions-api #3).
import { createRef } from 'react';

import { beforeEach, describe, expect, it, rs } from '@rstest/core';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';

import { APPROVAL_PENDING, CONVERSATION, EMPTY } from '../../../components/WallyAssistant/mocks';
import { useWallyComposerContext } from '../../../components/WallyAssistant/WallyComposerContext';
import { captureAnalyticsClicks } from '../../../testUtils/captureAnalyticsClicks';
import { Button } from '../Button';
import { ChatInput, ChatInputSubmit, ChatInputTextarea } from '../ChatInput';
import { WallyAssistant, type WallyAssistantProps } from './WallyAssistant';

// The lab Copyable copies through the behaviors `useCopy`: a clipboard stub, not a copyText mock.
const copyText = rs.fn((_text: string) => Promise.resolve());
beforeEach(() => {
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: copyText },
  });
});

const PROPS = '{"panel":"wally","surface":"drawer"}';
const noop = () => undefined;

const panel = (props: Partial<WallyAssistantProps> = {}) =>
  render(<WallyAssistant data-testid='wally' {...EMPTY} onSubmit={noop} {...props} />);

describe('WallyAssistant — analytics (docs/metrics/contract.md)', () => {
  it('root forwards data-*, aria-*, id and ref to the <section>', () => {
    const ref = createRef<HTMLElement>();
    render(
      <WallyAssistant
        {...EMPTY}
        onSubmit={noop}
        ref={ref}
        id='wally-panel'
        aria-describedby='hint'
        data-testid='wally'
        data-analytics-id='wally.panel'
        data-analytics-props={PROPS}
      />,
    );
    const root = screen.getByTestId('wally');
    expect(root.tagName).toBe('SECTION');
    expect(ref.current).toBe(root);
    expect(root).toHaveAttribute('id', 'wally-panel');
    expect(root).toHaveAttribute('aria-describedby', 'hint');
    expect(root).toHaveAttribute('data-analytics-id', 'wally.panel');
    expect(root.getAttribute('data-analytics-props')).toBe(PROPS);
  });

  it('a headerActions slot instance keeps its attributes and owns the click', async () => {
    const spy = captureAnalyticsClicks();
    panel({
      ...CONVERSATION,
      headerActions: (
        <Button aria-label='New chat' data-testid='new' data-analytics-id='wally.new'>
          New
        </Button>
      ),
    });
    await userEvent.click(screen.getByTestId('new'));
    expect(spy).toHaveBeenCalledWith('wally.new');
  });

  it('closed target → callback: a pill calls onSuggestionSelect(item)', async () => {
    const onSuggestionSelect = rs.fn();
    panel({ onSuggestionSelect });
    await userEvent.click(screen.getByTestId('wally--suggestion-0'));
    expect(onSuggestionSelect).toHaveBeenCalledWith(EMPTY.suggestions?.[0]);
  });

  it('closed target → callback: Send calls onSubmit(text), Stop calls onStop()', async () => {
    const onSubmit = rs.fn();
    const onStop = rs.fn();
    const { rerender } = panel({ onSubmit });
    await userEvent.type(screen.getByTestId('wally--input--textarea'), 'hi');
    await userEvent.click(screen.getByTestId('wally--input--submit'));
    expect(onSubmit).toHaveBeenCalledWith('hi');
    rerender(
      <WallyAssistant
        data-testid='wally'
        {...CONVERSATION}
        status='streaming'
        onSubmit={noop}
        onStop={onStop}
      />,
    );
    await userEvent.click(screen.getByTestId('wally--input--submit'));
    expect(onStop).toHaveBeenCalledTimes(1);
  });

  it('closed target → callback: a permission row calls onPermissionChange(permission, allowed)', async () => {
    const onPermissionChange = rs.fn();
    panel({ ...CONVERSATION, onPermissionChange });
    await userEvent.click(screen.getByTestId('wally--input--permissions--trigger'));
    await userEvent.click(screen.getByTestId('wally--input--permissions--item-0'));
    expect(onPermissionChange).toHaveBeenCalledWith(CONVERSATION.permissions?.[0], false);
  });

  it('closed target → callback: a context chip close calls onContextRemove(item)', async () => {
    const onContextRemove = rs.fn();
    const item = { id: 'c', label: 'Attacks' };
    panel({ context: [item], onContextRemove });
    await userEvent.click(screen.getByTestId('wally--input--context-0--close'));
    expect(onContextRemove).toHaveBeenCalledWith(item);
  });

  it('closed target → callback: a docked approval option calls onApprovalRespond(response, approval)', async () => {
    const onApprovalRespond = rs.fn();
    panel({ ...APPROVAL_PENDING, onApprovalRespond });
    await userEvent.click(screen.getByTestId('wally--approval-card--option-reject'));
    expect(onApprovalRespond).toHaveBeenCalledWith(
      expect.objectContaining({ approvalId: 'u1:reply:approval', kind: 'reject', approved: false }),
      expect.objectContaining({ id: 'u1:reply:approval' }),
    );
  });
});

describe('WallyAssistant — item attributes and the shared composer (WDS-211)', () => {
  const tag = (id: string) => ({ 'data-analytics-id': id, 'data-analytics-props': PROPS });

  it('the prebuilt panel forwards item attributes to suggestions, context remove and permission rows', async () => {
    panel({
      ...CONVERSATION,
      suggestions: CONVERSATION.suggestions?.map(s => ({ ...s, attributes: tag('SUGGEST') })),
      permissions: CONVERSATION.permissions?.map(p => ({ ...p, attributes: tag('PERM') })),
      onPermissionChange: noop,
      context: [{ id: 'c1', label: 'Rule 42', attributes: tag('CHIP_REMOVE') }],
      onContextRemove: noop,
    });
    const pill = screen.getByTestId('wally--suggestion-0');
    expect(pill).toHaveAttribute('data-analytics-id', 'SUGGEST');
    expect(pill.getAttribute('data-analytics-props')).toBe(PROPS);
    expect(screen.getByRole('button', { name: 'Remove Rule 42' })).toHaveAttribute(
      'data-analytics-id',
      'CHIP_REMOVE',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Permission settings' }));
    const rows = screen.getAllByTestId(/--item-\d+--input$/);
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) expect(row).toHaveAttribute('data-analytics-id', 'PERM');
  });

  const CustomInput = () => {
    const { inputProps, submitProps, state } = useWallyComposerContext();
    return (
      <ChatInput {...inputProps}>
        <ChatInputTextarea aria-label='Message' data-testid='ta' data-analytics-id='INPUT' />
        <ChatInputSubmit
          {...submitProps}
          sendLabel='Send'
          stopLabel='Stop'
          data-testid='send'
          data-analytics-id={state.running ? 'STOP' : 'SEND'}
        />
      </ChatInput>
    );
  };

  it('a custom input shares the composer with the footer suggestion pills', async () => {
    const onSubmit = rs.fn();
    panel({ ...CONVERSATION, onSubmit, input: <CustomInput /> });
    await userEvent.type(screen.getByTestId('ta'), 'draft');
    await userEvent.click(screen.getByTestId('wally--suggestion-0'));
    const first = CONVERSATION.suggestions?.[0];
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith(first?.prompt ?? first?.label);
    expect(screen.getByTestId('ta')).toHaveValue('');
  });

  it('Send/Stop is taggable from a custom input', () => {
    const { unmount } = panel({ ...CONVERSATION, input: <CustomInput /> });
    expect(screen.getByTestId('send')).toHaveAttribute('data-analytics-id', 'SEND');
    unmount();
    panel({ ...CONVERSATION, status: 'streaming', input: <CustomInput /> });
    expect(screen.getByTestId('send')).toHaveAttribute('data-analytics-id', 'STOP');
  });
});
