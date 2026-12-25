import { useRef } from 'react';

import { beforeEach, afterEach, describe, expect, it, rs } from '@rstest/core';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import { useArrowNav, type UseArrowNavOptions } from '../useArrowNav';

const Harness = ({
  options,
  hidden = false,
  disabled = false,
  removed = false,
  dir,
}: {
  options?: UseArrowNavOptions;
  hidden?: boolean;
  disabled?: boolean;
  removed?: boolean;
  dir?: string;
}) => {
  const ref = useRef<HTMLDivElement>(null);
  useArrowNav(ref, 'button', options);
  return (
    <div ref={ref} dir={dir}>
      <button data-testid='a' tabIndex={0}>
        A
      </button>
      {!removed && (
        <button data-testid='b' tabIndex={0} hidden={hidden} disabled={disabled}>
          B
        </button>
      )}
      <button data-testid='c'>C</button>
    </div>
  );
};
beforeEach(() => {
  rs.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(20);
  rs.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(20);
});
afterEach(() => rs.restoreAllMocks());

describe('useArrowNav', () => {
  it('normalizes multiple initial stops and preserves vertical wrapping defaults', () => {
    render(<Harness />);
    expect(screen.getByTestId('a')).toHaveAttribute('tabindex', '0');
    expect(screen.getByTestId('b')).toHaveAttribute('tabindex', '-1');
    screen.getByTestId('a').focus();
    fireEvent.keyDown(screen.getByTestId('a'), { key: 'ArrowUp' });
    expect(screen.getByTestId('c')).toHaveFocus();
    fireEvent.keyDown(screen.getByTestId('c'), { key: 'ArrowDown' });
    expect(screen.getByTestId('a')).toHaveFocus();
  });
  it('supports horizontal navigation, Home and End, without looping', () => {
    render(<Harness options={{ orientation: 'horizontal', loop: false }} />);
    screen.getByTestId('a').focus();
    fireEvent.keyDown(screen.getByTestId('a'), { key: 'ArrowLeft' });
    expect(screen.getByTestId('a')).toHaveFocus();
    fireEvent.keyDown(screen.getByTestId('a'), { key: 'End' });
    expect(screen.getByTestId('c')).toHaveFocus();
    fireEvent.keyDown(screen.getByTestId('c'), { key: 'Home' });
    expect(screen.getByTestId('a')).toHaveFocus();
  });
  it('retains the focused stop and resyncs when removed, hidden or disabled', async () => {
    const { rerender } = render(<Harness />);
    screen.getByTestId('b').focus();
    expect(screen.getByTestId('b')).toHaveAttribute('tabindex', '0');
    rerender(<Harness disabled />);
    await waitFor(() => expect(screen.getByTestId('a')).toHaveAttribute('tabindex', '0'));
    rerender(<Harness />);
    screen.getByTestId('b').focus();
    rerender(<Harness hidden />);
    await waitFor(() => expect(screen.getByTestId('a')).toHaveAttribute('tabindex', '0'));
    rerender(<Harness />);
    screen.getByTestId('b').focus();
    rerender(<Harness removed />);
    await waitFor(() => expect(screen.getByTestId('a')).toHaveAttribute('tabindex', '0'));
  });
  it('calls vertical escape callbacks and clicks on Enter by default', () => {
    const right = rs.fn();
    const enter = rs.fn();
    const clicked = rs.fn();
    render(<Harness options={{ onArrowRight: right, onEnter: enter }} />);
    const a = screen.getByTestId('a');
    a.addEventListener('click', clicked);
    a.focus();
    fireEvent.keyDown(a, { key: 'ArrowRight' });
    fireEvent.keyDown(a, { key: 'Enter' });
    expect(right).toHaveBeenCalledTimes(1);
    expect(enter).toHaveBeenCalledTimes(1);
    expect(clicked).toHaveBeenCalledTimes(1);
  });
  it('does not synthesize Enter when disabled by options', () => {
    const clicked = rs.fn();
    render(<Harness options={{ clickOnEnter: false }} />);
    const a = screen.getByTestId('a');
    a.addEventListener('click', clicked);
    a.focus();
    fireEvent.keyDown(a, { key: 'Enter' });
    expect(clicked).not.toHaveBeenCalled();
  });
  it('skips disabled items', () => {
    render(<Harness disabled />);
    screen.getByTestId('a').focus();
    fireEvent.keyDown(screen.getByTestId('a'), { key: 'ArrowDown' });
    expect(screen.getByTestId('c')).toHaveFocus();
  });
});
