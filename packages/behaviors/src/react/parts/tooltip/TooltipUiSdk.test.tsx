// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// The labelling and payload rows of `tooltip.test.ts`, on the React parts; plus ours for
// `toggleable`, `closeOnPress` and `window-blur`. Ours: with no `type` the trigger is described
// only while open (Ark's), so `type` is what keeps the content in the page.
import type { ComponentProps, ReactNode } from 'react';

import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { createController } from '../../../kernel/controller';
import type { TooltipApi } from '../../../primitives/tooltip/tooltipPrimitive';
import { query } from '../../../tests/dom';
import { Portal } from '../../Portal';
import { Content, Positioner, Root, Trigger } from './Tooltip';

type Props = ComponentProps<typeof Root> & { triggers?: ReactNode };

function Tip({ triggers, ...props }: Props) {
  return (
    <Root {...props}>
      {triggers ?? <Trigger aria-label='Save'>💾</Trigger>}
      <Portal>
        <Positioner>
          <Content>Saves the file</Content>
        </Positioner>
      </Portal>
    </Root>
  );
}

const mouse = { pointerType: 'mouse' };
const wait = (ms: number) => act(() => rs.advanceTimersByTime(ms));
const tip = () => document.querySelector('[role="tooltip"]');
const shownTip = () => query(document, '[role="tooltip"]', HTMLElement);
const button = (name: string) => screen.getByRole('button', { name });

beforeEach(() => {
  rs.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
});
afterEach(() => {
  rs.useRealTimers();
});

describe('tooltip type', () => {
  it('with no type, the content leaves the page while closed and describes only while open', () => {
    render(<Tip />);
    expect(tip()).toBe(null);
    expect(button('Save')).not.toHaveAttribute('aria-describedby');
  });

  it("'description' describes the trigger from the first render; the content is hidden while closed", () => {
    render(<Tip type='description' />);
    const content = shownTip();
    expect(content).toHaveAttribute('hidden');
    expect(content.parentElement).toHaveAttribute('hidden');
    expect(button('Save')).toHaveAttribute('aria-describedby', content.id);
    expect(button('Save')).not.toHaveAttribute('aria-labelledby');
  });

  it("'label' names the trigger instead, while closed and open", () => {
    render(<Tip type='label' triggers={<Trigger>💾</Trigger>} />);
    const content = shownTip();
    const trigger = screen.getByRole('button', { name: 'Saves the file' });
    expect(trigger).toHaveAttribute('aria-labelledby', content.id);
    fireEvent.pointerMove(trigger, mouse);
    wait(400);
    expect(tip()).not.toHaveAttribute('hidden');
    expect(trigger).toHaveAttribute('aria-labelledby', content.id);
    expect(trigger).not.toHaveAttribute('aria-describedby');
  });
});

describe('tooltip toggleable and closeOnPress', () => {
  it('toggleable: a press opens it, touch included, and the next press closes it', () => {
    const onOpenChange = rs.fn();
    render(<Tip toggleable onOpenChange={onOpenChange} />);
    fireEvent.pointerDown(button('Save'), { pointerType: 'touch', button: 0 });
    fireEvent.click(button('Save'));
    expect(tip()).not.toBe(null);
    expect(onOpenChange).toHaveBeenLastCalledWith(
      true,
      expect.objectContaining({ reason: 'trigger-press' }),
    );
    fireEvent.pointerDown(button('Save'), { pointerType: 'touch', button: 0 });
    fireEvent.click(button('Save'));
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'trigger-press' }),
    );
  });

  it('toggleable: a press keeps one the pointer opened, and leaving keeps a pressed one', () => {
    render(<Tip toggleable />);
    fireEvent.pointerMove(button('Save'), mouse);
    wait(400);
    expect(tip()).toHaveAttribute('data-state', 'open');
    fireEvent.pointerDown(button('Save'), { ...mouse, button: 0 });
    fireEvent.click(button('Save'));
    expect(tip()).toHaveAttribute('data-state', 'open');
    fireEvent.pointerLeave(button('Save'), mouse);
    wait(1000);
    expect(tip()).toHaveAttribute('data-state', 'open');
    fireEvent.click(button('Save'));
    expect(tip()?.getAttribute('data-state') ?? 'closed').toBe('closed');
  });

  it('closeOnPress false keeps it open on the press and the click', () => {
    render(<Tip closeOnPress={false} />);
    fireEvent.pointerMove(button('Save'), mouse);
    wait(400);
    fireEvent.pointerDown(button('Save'), { ...mouse, button: 0 });
    fireEvent.click(button('Save'));
    expect(tip()).toHaveAttribute('data-state', 'open');
  });

  it('closeOnPress wins over closeOnPointerDown', () => {
    render(<Tip closeOnPress closeOnPointerDown={false} />);
    fireEvent.pointerMove(button('Save'), mouse);
    wait(400);
    fireEvent.pointerDown(button('Save'), { ...mouse, button: 0 });
    expect(tip()).toBe(null);
  });
});

describe('tooltip window blur', () => {
  it('the window losing focus closes it with window-blur', () => {
    const onOpenChange = rs.fn();
    render(<Tip onOpenChange={onOpenChange} />);
    fireEvent.pointerMove(button('Save'), mouse);
    wait(400);
    act(() => {
      window.dispatchEvent(new FocusEvent('blur'));
    });
    expect(tip()).toBe(null);
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'window-blur' }),
    );
  });
});

describe('tooltip payload changes', () => {
  const rows = (
    <>
      <Trigger value='a' payload='Ada'>
        A
      </Trigger>
      <Trigger value='b' payload='Grace'>
        B
      </Trigger>
    </>
  );

  it('reports the payload it opens with, then each trigger that takes it over, with no open change', () => {
    const onOpenChange = rs.fn();
    const onPayloadChange = rs.fn();
    const controller = createController<TooltipApi>();
    render(
      <Tip
        triggers={rows}
        controller={controller}
        onOpenChange={onOpenChange}
        onPayloadChange={onPayloadChange}
      />,
    );
    fireEvent.pointerMove(button('A'), mouse);
    wait(400);
    expect(onPayloadChange).toHaveBeenLastCalledWith(
      'Ada',
      expect.objectContaining({ reason: 'trigger-hover' }),
    );
    expect(button('A')).toHaveAttribute('aria-describedby', shownTip().id);
    fireEvent.pointerLeave(button('A'), mouse);
    fireEvent.pointerMove(button('B'), mouse);
    expect(onPayloadChange).toHaveBeenLastCalledWith(
      'Grace',
      expect.objectContaining({ reason: 'trigger-hover' }),
    );
    expect(onOpenChange).toHaveBeenCalledOnce();
    expect(controller.payload()).toBe('Grace');
    expect(button('A')).not.toHaveAttribute('aria-describedby');
    expect(button('B')).toHaveAttribute('aria-describedby', shownTip().id);
    // Leaving the trigger that took it over closes it, after the delay.
    fireEvent.pointerLeave(button('B'), mouse);
    wait(150);
    expect(tip()).toBe(null);
  });

  it('canceling a payload change keeps the previous payload', () => {
    const controller = createController<TooltipApi>();
    render(
      <Tip
        triggers={rows}
        controller={controller}
        onPayloadChange={(payload, details) => payload === 'Grace' && details.cancel()}
      />,
    );
    fireEvent.pointerMove(button('A'), mouse);
    wait(400);
    fireEvent.pointerMove(button('B'), mouse);
    expect(controller.payload()).toBe('Ada');
  });

  it("a controller's open({ payload }) while open replaces it, with reason imperative", () => {
    const onPayloadChange = rs.fn();
    const controller = createController<TooltipApi>();
    render(<Tip controller={controller} onPayloadChange={onPayloadChange} />);
    act(() => {
      controller.open({ payload: 'Ada' });
    });
    act(() => {
      controller.open();
    });
    act(() => {
      controller.open({ payload: 'Ada' });
    });
    expect(onPayloadChange).toHaveBeenCalledOnce();
    act(() => {
      controller.open({ payload: 'Grace' });
    });
    expect(onPayloadChange).toHaveBeenLastCalledWith(
      'Grace',
      expect.objectContaining({ reason: 'imperative' }),
    );
    expect(controller.payload()).toBe('Grace');
  });
});
