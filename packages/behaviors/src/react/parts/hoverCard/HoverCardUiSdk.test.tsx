// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// The hover card rows of `tooltip.test.ts` (disabled, payload) on the React parts; plus ours for
// Tab `flow` (UI SDK's preset, ours only by option) and `window-blur`.
import type { ComponentProps, ReactNode } from 'react';

import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { createController } from '../../../kernel/controller';
import type { HoverCardApi } from '../../../primitives/hoverCard/hoverCardPrimitive';
import { keys } from '../../../testing/input';
import { Portal } from '../../Portal';
import { Content, Positioner, Root, Trigger } from './HoverCard';

type Props = ComponentProps<typeof Root> & { triggers?: ReactNode };

function Card({ triggers, ...props }: Props) {
  return (
    <>
      <button type='button'>before</button>
      <Root {...props}>
        {triggers ?? (
          <Trigger asChild>
            <a href='#jane'>Jane</a>
          </Trigger>
        )}
        <Portal>
          <Positioner>
            <Content data-testid='card'>
              <button type='button'>Follow</button>
            </Content>
          </Positioner>
        </Portal>
      </Root>
      <button type='button'>after</button>
    </>
  );
}

const mouse = { pointerType: 'mouse' };
const wait = (ms: number) => act(() => rs.advanceTimersByTime(ms));
const card = () => screen.queryByTestId('card');
const link = (name: string) => screen.getByRole('link', { name });

describe('hover card disabled', () => {
  beforeEach(() => {
    rs.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  });
  afterEach(() => {
    rs.useRealTimers();
  });

  it('never opens on hover or focus, and closes when it turns disabled', () => {
    const onOpenChange = rs.fn();
    const { rerender } = render(<Card disabled onOpenChange={onOpenChange} />);
    fireEvent.pointerEnter(link('Jane'), mouse);
    wait(600);
    expect(card()).toBe(null);
    rerender(<Card onOpenChange={onOpenChange} />);
    fireEvent.pointerEnter(link('Jane'), mouse);
    wait(600);
    expect(card()).not.toBe(null);
    rerender(<Card disabled onOpenChange={onOpenChange} />);
    expect(card()).toBe(null);
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'disabled' }),
    );
  });

  it('the window losing focus closes it with window-blur', () => {
    const onOpenChange = rs.fn();
    render(<Card onOpenChange={onOpenChange} />);
    fireEvent.pointerEnter(link('Jane'), mouse);
    wait(600);
    act(() => {
      window.dispatchEvent(new FocusEvent('blur'));
    });
    expect(card()).toBe(null);
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'window-blur' }),
    );
  });

  it('a hover card reports each link that takes it over', () => {
    const onPayloadChange = rs.fn();
    const controller = createController<HoverCardApi>();
    render(
      <Card
        controller={controller}
        onPayloadChange={onPayloadChange}
        triggers={
          <>
            <Trigger asChild value='ada' payload='Ada'>
              <a href='#ada'>Ada</a>
            </Trigger>
            <Trigger asChild value='grace' payload='Grace'>
              <a href='#grace'>Grace</a>
            </Trigger>
          </>
        }
      />,
    );
    fireEvent.pointerEnter(link('Ada'), mouse);
    wait(600);
    expect(link('Ada')).toHaveAttribute('data-state', 'open');
    fireEvent.pointerLeave(link('Ada'), mouse);
    fireEvent.pointerEnter(link('Grace'), mouse);
    expect(onPayloadChange.mock.calls.map(([payload]) => payload)).toEqual(['Ada', 'Grace']);
    expect(controller.payload()).toBe('Grace');
    expect(link('Ada')).toHaveAttribute('data-state', 'closed');
    expect(link('Grace')).toHaveAttribute('data-state', 'open');
  });
});

describe('hover card Tab', () => {
  it("'native' (default, the DS): Tab goes on to the page and the blur closes it", async () => {
    render(<Card defaultOpen />);
    act(() => link('Jane').focus());
    await keys(document, ['Tab']);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'after' }));
    expect(card()).toBe(null);
  });

  it("'flow': Tab goes into the card, past its end on to what follows the trigger, and closes it", async () => {
    const onOpenChange = rs.fn();
    render(<Card defaultOpen tab='flow' onOpenChange={onOpenChange} />);
    act(() => link('Jane').focus());
    await keys(document, ['Tab']);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Follow' }));
    expect(card()).not.toBe(null);
    await keys(document, ['Tab']);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'after' }));
    await act(() => new Promise(resolve => requestAnimationFrame(resolve)));
    expect(card()).toBe(null);
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'focus-out' }),
    );
  });
});
