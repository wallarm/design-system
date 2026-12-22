import { describe, expect, it, rs } from '@rstest/core';
import { act, renderHook } from '@testing-library/react';

import { APPROVAL_PENDING, CONVERSATION } from '../mocks';
import { DEFAULT_CHAT_LABELS } from '../model/labels';
import { useWallyComposerContext } from '../WallyComposerContext';
import { useChatLabels } from './useChatLabels';
import { useWallyComposer, type WallyComposerOptions } from './useWallyComposer';

const composer = (options: Partial<WallyComposerOptions> = {}) => {
  const onSubmit = rs.fn();
  const hook = renderHook(() =>
    useWallyComposer({ messages: CONVERSATION.messages, onSubmit, ...options }),
  );
  return { onSubmit, hook };
};

describe('useWallyComposer', () => {
  it('submit trims and calls onSubmit', () => {
    const { onSubmit, hook } = composer();
    act(() => hook.result.current.submit('  hi  '));
    expect(onSubmit).toHaveBeenCalledWith('hi');
  });

  it.each([
    ['empty', {}, '   '],
    ['disabled', { disabled: true }, 'hi'],
    ['running', { status: 'streaming' as const }, 'hi'],
    ['awaiting approval', { messages: APPROVAL_PENDING.messages }, 'hi'],
  ])('%s → no submit', (_name, options, text) => {
    const { onSubmit, hook } = composer(options);
    act(() => hook.result.current.submit(text));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('uncontrolled draft clears after a send', () => {
    const { hook } = composer();
    act(() => hook.result.current.setDraft('hi'));
    expect(hook.result.current.draft).toBe('hi');
    act(() => hook.result.current.submit(hook.result.current.draft));
    expect(hook.result.current.draft).toBe('');
  });

  it('controlled value is not cleared and onValueChange is not called by submit', () => {
    const onValueChange = rs.fn();
    const { onSubmit, hook } = composer({ value: 'hi', onValueChange });
    act(() => hook.result.current.submit('hi'));
    expect(onSubmit).toHaveBeenCalledWith('hi');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(hook.result.current.draft).toBe('hi');
  });

  it('controlled value with a pending approval: no submit, draft kept', () => {
    const { onSubmit, hook } = composer({ value: 'hi', messages: APPROVAL_PENDING.messages });
    act(() => hook.result.current.submit('hi'));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(hook.result.current.draft).toBe('hi');
  });

  it('selectSuggestion defaults to submit(prompt ?? label)', () => {
    const { onSubmit, hook } = composer();
    act(() => hook.result.current.selectSuggestion({ id: 'a', label: 'Label', prompt: 'Prompt' }));
    act(() => hook.result.current.selectSuggestion({ id: 'b', label: 'Only label' }));
    expect(onSubmit.mock.calls).toEqual([['Prompt'], ['Only label']]);
  });

  it('selectSuggestion uses onSuggestionSelect when given, not onSubmit', () => {
    const onSuggestionSelect = rs.fn();
    const { onSubmit, hook } = composer({ onSuggestionSelect });
    const item = { id: 'a', label: 'L' };
    act(() => hook.result.current.selectSuggestion(item));
    expect(onSuggestionSelect).toHaveBeenCalledWith(item);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submitProps.disabled only while awaiting approval and not running; canSend needs text', () => {
    expect(composer().hook.result.current.submitProps.disabled).toBe(false);
    expect(
      composer({ messages: APPROVAL_PENDING.messages }).hook.result.current.submitProps.disabled,
    ).toBe(true);
    const { hook } = composer();
    expect(hook.result.current.canSend).toBe(false);
    act(() => hook.result.current.setDraft('x'));
    expect(hook.result.current.canSend).toBe(true);
  });

  it('inputProps wire the ChatInput', () => {
    const onStop = rs.fn();
    const { hook } = composer({ status: 'streaming', onStop, disabled: true });
    const { inputProps } = hook.result.current;
    expect(inputProps.isRunning).toBe(true);
    expect(inputProps.onStop).toBe(onStop);
    expect(inputProps.disabled).toBe(true);
    expect(inputProps.value).toBe('');
  });

  it('useWallyComposerContext outside a provider throws', () => {
    expect(() => renderHook(() => useWallyComposerContext())).toThrow(
      'useWallyComposerContext must be used inside WallyAssistant or WallyComposerProvider',
    );
  });
});

describe('useChatLabels', () => {
  it('merges over the defaults', () => {
    const { result } = renderHook(() => useChatLabels({ send: 'Go' }));
    expect(result.current).toEqual({ ...DEFAULT_CHAT_LABELS, send: 'Go' });
  });
});
