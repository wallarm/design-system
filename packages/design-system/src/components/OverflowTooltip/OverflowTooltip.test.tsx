import { createRef } from 'react';

import { describe, expect, it, rs } from '@rstest/core';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { OverflowTooltip } from './OverflowTooltip';
import { OverflowTooltipContent } from './OverflowTooltipContent';
import { OverflowTooltipTrigger } from './OverflowTooltipTrigger';

const setSize = (element: HTMLElement, scrollWidth: number, clientWidth: number) => {
  Object.defineProperty(element, 'scrollWidth', { configurable: true, value: scrollWidth });
  Object.defineProperty(element, 'clientWidth', { configurable: true, value: clientWidth });
};

const renderTooltip = () =>
  render(
    <OverflowTooltip>
      <OverflowTooltipTrigger>
        <div data-testid='text' className='truncate'>
          A long text that is truncated
        </div>
      </OverflowTooltipTrigger>
      <OverflowTooltipContent>A long text that is truncated</OverflowTooltipContent>
    </OverflowTooltip>,
  );

describe('OverflowTooltip', () => {
  it('opens on the first hover of truncated text', async () => {
    renderTooltip();
    const text = screen.getByTestId('text');
    setSize(text, 670, 300);

    // A browser dispatches the pointer entering and its first move in one go, with no render in
    // between, and then the pointer rests. act() would render between the two, so it is off here.
    const actEnvironment: unknown = Reflect.get(globalThis, 'IS_REACT_ACT_ENVIRONMENT');
    Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', false);
    try {
      text.dispatchEvent(new MouseEvent('pointerover', { bubbles: true }));
      text.dispatchEvent(new MouseEvent('pointermove', { bubbles: true }));

      expect(await screen.findByRole('tooltip', {}, { timeout: 2000 })).toBeInTheDocument();
    } finally {
      Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', actEnvironment);
    }
  });

  it('stays closed when the text fits', async () => {
    const user = userEvent.setup();
    renderTooltip();
    const text = screen.getByTestId('text');
    setSize(text, 300, 300);

    await user.hover(text);
    await new Promise(resolve => setTimeout(resolve, 600));

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });
});

describe('OverflowTooltip refs', () => {
  it('preserves the child and forwarded callback ref cleanup on unmount', () => {
    const childCleanup = rs.fn();
    const outerCleanup = rs.fn();
    const childRef = rs.fn(() => childCleanup);
    const outerRef = rs.fn(() => outerCleanup);
    const { unmount } = render(
      <OverflowTooltip>
        <OverflowTooltipTrigger ref={outerRef}>
          <span ref={childRef}>Trigger</span>
        </OverflowTooltipTrigger>
      </OverflowTooltip>,
    );
    const node = screen.getByText('Trigger');
    expect(childRef).toHaveBeenCalledWith(node);
    expect(outerRef).toHaveBeenCalledWith(node);
    unmount();
    expect(childCleanup).toHaveBeenCalledOnce();
    expect(outerCleanup).toHaveBeenCalledOnce();
  });

  it('clears the child and forwarded object refs on unmount', () => {
    const childRef = createRef<HTMLSpanElement>();
    const outerRef = createRef<HTMLElement>();
    const { unmount } = render(
      <OverflowTooltip>
        <OverflowTooltipTrigger ref={outerRef}>
          <span ref={childRef}>Trigger</span>
        </OverflowTooltipTrigger>
      </OverflowTooltip>,
    );
    expect(childRef.current).toBe(screen.getByText('Trigger'));
    expect(outerRef.current).toBe(childRef.current);
    unmount();
    expect(childRef.current).toBeNull();
    expect(outerRef.current).toBeNull();
  });
});
