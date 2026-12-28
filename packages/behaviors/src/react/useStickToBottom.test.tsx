import { expect, test } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';

import { useStickToBottom } from './useStickToBottom';

function scrollable(el: HTMLElement, height: number, content: number) {
  let top = 0;
  Object.defineProperties(el, {
    clientHeight: { get: () => height },
    scrollHeight: { get: () => Math.max(height, content) },
    scrollTop: {
      get: () => top,
      set: (value: number) => {
        top = Math.max(0, Math.min(value, Math.max(0, content - height)));
      },
    },
  });
}

const changes: boolean[] = [];
const refs = new Set<unknown>();

function Log() {
  const { ref, state, scrollToBottom } = useStickToBottom({
    onChange: next => changes.push(next.following),
  });
  refs.add(ref);
  const attach = (el: HTMLDivElement | null) => {
    if (el && !Object.hasOwn(el, 'scrollTop')) scrollable(el, 100, 500);
    return ref(el);
  };
  const jump = () => scrollToBottom();
  return (
    <>
      <div ref={attach} data-testid='log' />
      <p data-testid='state'>{state.following ? 'following' : 'away'}</p>
      <button type='button' data-testid='jump' onClick={jump}>
        Jump to latest
      </button>
    </>
  );
}

test("the hook's state follows the log and scrollToBottom follows again", () => {
  changes.length = 0;
  refs.clear();
  render(<Log />);
  const log = screen.getByTestId('log');
  expect(log.scrollTop).toBe(400);
  expect(screen.getByTestId('state').textContent).toBe('following');
  act(() => {
    log.dispatchEvent(new WheelEvent('wheel', { deltaY: -50 }));
    log.scrollTop = 200;
    log.dispatchEvent(new Event('scroll'));
  });
  expect(screen.getByTestId('state').textContent).toBe('away');
  act(() => screen.getByTestId('jump').click());
  expect(screen.getByTestId('state').textContent).toBe('following');
  expect(log.scrollTop).toBe(400);
  // onChange is read through the latest options.
  expect(changes.at(0)).toBe(false);
  expect(changes.at(-1)).toBe(true);
  // One ref for the hook's lifetime, so a re-render never reconnects the scroller.
  expect(refs.size).toBe(1);
});
