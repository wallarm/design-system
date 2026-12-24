// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// From `packages/core/test/drawer.test.ts` and `drawer-snap-points.test.ts`, on our React parts:
// the instance's api through `useDrawerState`, and a page and sheet 1000px tall, since jsdom lays
// nothing out. Ours: the handle, swipe, resize handle, agent and pattern cases; the `modalAbove`
// and option hand-over (`relays`) cases are left out, as our drawer has no `modalAbove`.
import { type ComponentProps, useState } from 'react';

import { afterAll, beforeAll, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { createAgent } from '../../../agent';
import type { DrawerApi } from '../../../primitives/drawer/drawerPrimitive';
import { patternProblems } from '../../../testing';
import { drag, settle, trustedEvent } from '../../../testing/input';
import {
  Backdrop,
  Close,
  Content,
  Handle,
  Positioner,
  ResizeHandle,
  Root,
  Title,
  Trigger,
  useDrawerState,
} from './Drawer';

const sizes = ['offsetHeight', 'clientHeight', 'offsetWidth', 'clientWidth'] as const;
const saved = sizes.map(name => Object.getOwnPropertyDescriptor(HTMLElement.prototype, name));
beforeAll(() => {
  for (const name of sizes) {
    Object.defineProperty(HTMLElement.prototype, name, { configurable: true, get: () => 1000 });
  }
});
afterAll(() => {
  sizes.forEach((name, index) => {
    const descriptor = saved[index];
    if (descriptor) Object.defineProperty(HTMLElement.prototype, name, descriptor);
  });
});

let api: DrawerApi;
const Api = () => {
  const found = useDrawerState((_state, drawerApi) => drawerApi);
  // oxlint-disable-next-line react/globals -- the probe hands the hook's value to the test
  if (found) api = found;
  return null;
};

function Fixture(props: ComponentProps<typeof Root>) {
  return (
    <Root data-testid='drawer' {...props}>
      <Api />
      <Trigger>Open</Trigger>
      <Backdrop />
      <Positioner>
        <Content>
          <Handle aria-label='Expand' />
          <ResizeHandle aria-label='Resize' />
          <Title>Filters</Title>
          <Close>Done</Close>
        </Content>
      </Positioner>
    </Root>
  );
}

const content = () => screen.getByTestId('drawer--content');
const snapAttr = () => content().getAttribute('data-snap-point');

describe('snap points while closed', () => {
  it('a snap point set while closed is where it opens next', async () => {
    render(<Fixture snapPoints={[0.25, 0.5, 1]} />);
    act(() => {
      api.setSnapPoint(1);
    });
    expect(api.getSnapPoint()).toBe(1);
    act(() => {
      api.setOpen(true);
    });
    await settle();
    expect(snapAttr()).toBe('1');
  });

  it('an uncontrolled drawer opens at its default snap point again once it unmounts', async () => {
    render(<Fixture snapPoints={[0.25, 0.5, 1]} />);
    act(() => {
      api.setOpen(true);
    });
    act(() => {
      api.setSnapPoint(1);
    });
    act(() => {
      api.setOpen(false);
    });
    await settle();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(api.getSnapPoint()).toBeNull();
    act(() => {
      api.setOpen(true);
    });
    await settle();
    expect(snapAttr()).toBe('0.25');
  });

  it('a controlled snap point stays as passed while closed', async () => {
    render(<Fixture snapPoints={[0.25, 0.5, 1]} snapPoint={0.5} />);
    act(() => {
      api.setOpen(true);
    });
    act(() => {
      api.setOpen(false);
    });
    await settle();
    expect(api.getSnapPoint()).toBe(0.5);
  });
});

describe('opened through `open`', () => {
  it.each([{ open: true }, { defaultOpen: true }])(
    'initial open state includes its snap point for %j',
    open => {
      render(<Fixture {...open} snapPoints={[0.25, 1]} defaultSnapPoint={0.25} />);
      expect(snapAttr()).toBe('0.25');
      expect(content().getAttribute('aria-modal')).toBe('true');
    },
  );

  it('controlled closed state has no initial snap point', () => {
    render(<Fixture open={false} snapPoints={[0.25, 1]} />);
    expect(api.getSnapPoint()).toBeNull();
  });

  it('an initially controlled snap point overrides its default', () => {
    render(<Fixture open snapPoints={[0.25, 1]} defaultSnapPoint={0.25} snapPoint={1} />);
    expect(snapAttr()).toBe('1');
  });
});

describe('snap points that change', () => {
  it('an open drawer whose snap point leaves its snap points rests on the first new one', async () => {
    const view = render(<Fixture defaultOpen snapPoints={[0.5, 1]} defaultSnapPoint={0.5} />);
    await settle();
    view.rerender(<Fixture defaultOpen snapPoints={[0.2, 0.6]} defaultSnapPoint={0.5} />);
    await settle();
    expect(api.getSnapPoint()).toBe(0.2);
  });

  it('an open drawer whose snap point leaves its snap points rests on its default when they keep it', async () => {
    const view = render(<Fixture defaultOpen snapPoints={[0.5, 1]} defaultSnapPoint={0.6} />);
    await settle();
    view.rerender(<Fixture defaultOpen snapPoints={[0.2, 0.6, 0.9]} defaultSnapPoint={0.6} />);
    await settle();
    expect(api.getSnapPoint()).toBe(0.6);
  });

  it('an open drawer whose snap point and default both leave its snap points moves to the first left', async () => {
    const view = render(<Fixture defaultOpen snapPoints={[0.5, 1]} defaultSnapPoint={0.5} />);
    view.rerender(<Fixture defaultOpen snapPoints={[1]} defaultSnapPoint={0.5} />);
    await settle();
    expect(api.getSnapPoint()).toBe(1);
  });

  it('an open drawer whose snap points become empty keeps a snap point', async () => {
    const view = render(<Fixture defaultOpen snapPoints={[0.5, 1]} />);
    view.rerender(<Fixture defaultOpen snapPoints={[]} />);
    await settle();
    expect(api.getSnapPoint()).not.toBeNull();
  });
});

describe('the handle', () => {
  it('a press goes to the next larger snap point and wraps; arrows step, Home and End jump', async () => {
    const onSnapPointChange = rs.fn();
    render(
      <Fixture defaultOpen snapPoints={[0.25, 0.5, 1]} onSnapPointChange={onSnapPointChange} />,
    );
    await settle();
    const handle = screen.getByRole('button', { name: 'Expand' });
    fireEvent.click(handle);
    expect(snapAttr()).toBe('0.5');
    expect(onSnapPointChange.mock.calls[0]?.[1].reason).toBe('handle-press');
    fireEvent.keyDown(handle, { key: 'ArrowUp' });
    expect(snapAttr()).toBe('1');
    expect(content().hasAttribute('data-expanded')).toBe(true);
    expect(handle.hasAttribute('data-expanded')).toBe(true);
    fireEvent.click(handle);
    expect(snapAttr()).toBe('0.25');
    fireEvent.keyDown(handle, { key: 'End' });
    expect(snapAttr()).toBe('1');
    fireEvent.keyDown(handle, { key: 'ArrowDown' });
    expect(snapAttr()).toBe('0.5');
    fireEvent.keyDown(handle, { key: 'Home' });
    expect(snapAttr()).toBe('0.25');
    expect(onSnapPointChange.mock.calls.at(-1)?.[1].reason).toBe('handle-key');
  });

  it("a side drawer's arrows follow its side", async () => {
    render(<Fixture defaultOpen side='right' snapPoints={[0.25, 1]} />);
    await settle();
    const handle = screen.getByRole('button', { name: 'Expand' });
    fireEvent.keyDown(handle, { key: 'ArrowLeft' });
    expect(snapAttr()).toBe('1');
    fireEvent.keyDown(handle, { key: 'ArrowRight' });
    expect(snapAttr()).toBe('0.25');
  });
});

describe('swiping', () => {
  it('a drag toward its edge dismisses it as a swipe', async () => {
    const onOpenChange = rs.fn();
    render(<Fixture defaultOpen onOpenChange={onOpenChange} />);
    await settle();
    await drag(screen.getByRole('heading'), { by: { x: 0, y: 900 } });
    expect(onOpenChange).toHaveBeenCalledWith(false, expect.objectContaining({ reason: 'swipe' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('a drag to another snap point moves it there', async () => {
    render(<Fixture defaultOpen snapPoints={[0.5, 1]} />);
    await settle();
    await drag(screen.getByRole('heading'), { by: { x: 0, y: -480 } });
    expect(snapAttr()).toBe('1');
  });

  it('a short drag springs back', async () => {
    render(<Fixture defaultOpen snapPoints={[0.5, 1]} />);
    await settle();
    await drag(screen.getByRole('heading'), { by: { x: 0, y: 40 } });
    expect(snapAttr()).toBe('0.5');
    expect(screen.getByRole('dialog')).toBeTruthy();
  });

  it('with `dismissible` false, a swipe is refused and reported', async () => {
    const onDismissAttempt = rs.fn();
    render(<Fixture defaultOpen dismissible={false} onDismissAttempt={onDismissAttempt} />);
    await settle();
    await drag(screen.getByRole('heading'), { by: { x: 0, y: 5000 } });
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(onDismissAttempt).toHaveBeenCalledWith(expect.objectContaining({ reason: 'swipe' }));
  });

  it('a refused swipe from a larger snap point settles on the smallest', async () => {
    render(<Fixture defaultOpen dismissible={false} snapPoints={[0.5, 1]} defaultSnapPoint={1} />);
    await settle();
    await drag(screen.getByRole('heading'), { by: { x: 0, y: 5000 } });
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(snapAttr()).toBe('0.5');
  });

  // Ours, after `packages/core/test/gesture/projection.test.ts` ("a fling moves at least one
  // candidate in its direction") on the sheet: the same 100px up, from 0.5 of [0.5, 1], snaps to
  // 1 in 50ms and springs back in 1s. Only the release velocity tells them apart (moves are
  // read a frame at a time, so each gets its own frame and its own time stamp).
  const swipe = async (ms: number) => {
    const el = screen.getByRole('heading');
    const send = (target: EventTarget, type: string, y: number, at: number) => {
      const event = new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        composed: true,
        clientX: 0,
        clientY: y,
        button: type === 'pointermove' ? -1 : 0,
        buttons: type === 'pointerup' ? 0 : 1,
        pointerId: 1,
        pointerType: 'touch',
        isPrimary: true,
      });
      Object.defineProperty(event, 'timeStamp', { value: at });
      target.dispatchEvent(trustedEvent(event));
    };
    const start = performance.now();
    send(el, 'pointerdown', 500, start);
    for (let step = 1; step <= 10; step++) {
      send(el, 'pointermove', 500 - step * 10, start + (ms * step) / 10);
      // A drag reads one move a frame.
      await act(() => new Promise(resolve => requestAnimationFrame(resolve)));
    }
    send(el, 'pointerup', 400, start + ms + 5);
    await settle();
  };

  it('a short fast swipe flings it to the next snap point', async () => {
    render(<Fixture defaultOpen snapPoints={[0.5, 1]} />);
    await settle();
    await swipe(50);
    expect(snapAttr()).toBe('1');
  });

  it('the same swipe made slowly springs back', async () => {
    render(<Fixture defaultOpen snapPoints={[0.5, 1]} />);
    await settle();
    await swipe(1000);
    expect(snapAttr()).toBe('0.5');
  });

  it('a drag on a control does not move it', async () => {
    const onOpenChange = rs.fn();
    render(<Fixture defaultOpen onOpenChange={onOpenChange} />);
    await settle();
    await drag(screen.getByRole('button', { name: 'Done' }), { by: { x: 0, y: 900 } });
    expect(onOpenChange).not.toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: 'swipe' }),
    );
  });
});

describe("motion: 'css'", () => {
  it('the sheet moves it by default', async () => {
    render(<Fixture defaultOpen={false} />);
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    await act(settle);
    expect(content().style.willChange).toBe('translate');
  });

  it('leaves its motion to CSS: no translate or backdrop opacity, no swipe, unmounts after the exit animation', async () => {
    const style = document.head.appendChild(document.createElement('style'));
    style.textContent =
      '[data-testid="drawer--content"][data-state="closed"] { animation-name: out; }';
    const onOpenChange = rs.fn();
    render(<Fixture motion='css' onOpenChange={onOpenChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    await act(settle);
    const el = content();
    const backdrop = screen.getByTestId('drawer--backdrop');
    expect(el.style.translate).toBe('');
    expect(el.style.willChange).toBe('');
    expect(backdrop.style.opacity).toBe('');
    await drag(screen.getByRole('heading'), { by: { x: 0, y: 900 } });
    expect(onOpenChange).not.toHaveBeenCalledWith(false, expect.anything());
    fireEvent.keyDown(el, { key: 'Escape' });
    await act(settle);
    expect(el).toHaveAttribute('data-state', 'closed');
    expect(el.isConnected).toBe(true);
    expect(el.style.translate).toBe('');
    expect(backdrop.style.opacity).toBe('');
    fireEvent.animationEnd(el);
    await act(settle);
    expect(el.isConnected).toBe(false);
    style.remove();
  });
});

describe('the resize handle', () => {
  it('a drag away from the edge resizes it and commits once', async () => {
    const onSizeChange = rs.fn();
    const onSizeCommit = rs.fn();
    render(
      <Fixture
        defaultOpen
        side='right'
        defaultSize={400}
        minSize={300}
        maxSize={600}
        onSizeChange={onSizeChange}
        onSizeCommit={onSizeCommit}
      />,
    );
    await settle();
    const handle = screen.getByRole('separator', { name: 'Resize' });
    expect(handle.getAttribute('aria-orientation')).toBe('vertical');
    await drag(handle, { by: { x: -100, y: 0 } });
    expect(onSizeChange.mock.calls.at(-1)?.[0]).toBe(500);
    expect(onSizeCommit).toHaveBeenCalledTimes(1);
    expect(onSizeCommit.mock.calls[0]?.[0]).toBe(500);
    expect(content().style.getPropertyValue('--drawer-size')).toBe('500px');
    expect(screen.getByRole('dialog')).toBeTruthy();
    // Clamped to `maxSize`.
    await drag(handle, { by: { x: -400, y: 0 } });
    expect(content().style.getPropertyValue('--drawer-size')).toBe('600px');
  });

  it('arrows step it, Shift steps further, Home and End go to the bounds', () => {
    render(<Fixture defaultOpen side='right' defaultSize={400} minSize={300} maxSize={600} />);
    const handle = screen.getByRole('separator', { name: 'Resize' });
    expect(handle.getAttribute('aria-valuemin')).toBe('300');
    expect(handle.getAttribute('aria-valuemax')).toBe('600');
    fireEvent.keyDown(handle, { key: 'ArrowLeft' });
    expect(handle.getAttribute('aria-valuenow')).toBe('410');
    fireEvent.keyDown(handle, { key: 'ArrowRight', shiftKey: true });
    expect(handle.getAttribute('aria-valuenow')).toBe('360');
    fireEvent.keyDown(handle, { key: 'End' });
    expect(handle.getAttribute('aria-valuenow')).toBe('600');
    fireEvent.keyDown(handle, { key: 'Home' });
    expect(handle.getAttribute('aria-valuenow')).toBe('300');
  });

  it('a controlled size moves only when its owner takes the change', () => {
    function Controlled() {
      const [size, setSize] = useState(400);
      return <Fixture defaultOpen side='left' size={size} onSizeChange={setSize} />;
    }
    render(<Controlled />);
    const handle = screen.getByRole('separator', { name: 'Resize' });
    fireEvent.keyDown(handle, { key: 'ArrowRight' });
    expect(handle.getAttribute('aria-valuenow')).toBe('410');
  });
});

describe('the dialog it composes', () => {
  it('the trigger opens it, Escape closes it, focus comes back', async () => {
    render(<Fixture snapPoints={[0.5]} />);
    const trigger = screen.getByRole('button', { name: 'Open' });
    trigger.focus();
    fireEvent.click(trigger);
    await settle();
    expect(screen.getByRole('dialog').getAttribute('aria-labelledby')).toBeTruthy();
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
    await settle();
    await new Promise(resolve => setTimeout(resolve));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("a Close part takes Dialog's `action` and `value`: it closes once the action resolves", async () => {
    let finish = () => {};
    const action = () =>
      new Promise<void>(resolve => {
        finish = resolve;
      });
    const onOpenChange = rs.fn();
    render(
      <Root defaultOpen onOpenChange={onOpenChange}>
        <Positioner>
          <Content>
            <Title>Rule</Title>
            <Close action={action} value='save'>
              Save
            </Close>
          </Content>
        </Positioner>
      </Root>,
    );
    await settle();
    const save = screen.getByRole('button', { name: 'Save' });
    fireEvent.click(save);
    expect(save.hasAttribute('data-pending')).toBe(true);
    expect(onOpenChange).not.toHaveBeenCalled();
    await act(async () => {
      finish();
    });
    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: 'close-press', returnValue: 'save' }),
    );
  });

  it('the positioner puts the sheet against its edge, mirrored right to left', async () => {
    document.documentElement.dir = 'rtl';
    try {
      render(<Fixture defaultOpen side='start' />);
      await settle();
      expect(content().getAttribute('data-side')).toBe('right');
      expect(screen.getByTestId('drawer--positioner').style.justifyContent).toBe('flex-start');
    } finally {
      document.documentElement.dir = '';
    }
  });

  it('an agent opens, moves and resizes it', async () => {
    render(<Fixture snapPoints={[0.5, 1]} side='right' />);
    act(() => {
      api.setOpen(true);
    });
    await settle();
    act(() => {
      api.setSnapPoint(1);
      api.setSize(420);
    });
    expect(snapAttr()).toBe('1');
    expect(content().style.getPropertyValue('--drawer-size')).toBe('420px');
  });

  it('agent steps reach the callbacks with the source agent', async () => {
    const onSizeChange = rs.fn();
    const onSnapPointChange = rs.fn();
    const onOpenChange = rs.fn();
    render(
      <Fixture
        defaultOpen
        side='right'
        snapPoints={[0.5, 1]}
        onSizeChange={onSizeChange}
        onSnapPointChange={onSnapPointChange}
        onOpenChange={onOpenChange}
      />,
    );
    await settle();
    const agent = createAgent();
    const ref = agent.snapshot().find(component => component.component === 'drawer')?.ref ?? '';
    await agent.act({
      steps: [
        { ref, action: 'setSize', args: [420] },
        { ref, action: 'setSnapPoint', args: [1] },
        { ref, action: 'setOpen', args: [false] },
      ],
    });
    const agentSource = expect.objectContaining({ source: 'agent' });
    expect(onSizeChange).toHaveBeenCalledWith(420, agentSource);
    expect(onSnapPointChange).toHaveBeenCalledWith(1, agentSource);
    expect(onOpenChange).toHaveBeenCalledWith(false, agentSource);
  });

  it("checkPattern(content, 'dialog') gives 0 problems", async () => {
    const { container } = render(<Fixture />);
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    await settle();
    expect(await patternProblems(container, 'dialog')).toEqual([]);
  });
});

describe('UI SDK f128ea6e: the close-focus hold of the dialog it composes', () => {
  it('closing a drawer moves focus to the trigger before the content leaves', async () => {
    render(<Fixture defaultOpen />);
    await act(settle);
    const inside = screen.getByRole('button', { name: 'Done' });
    act(() => inside.focus());
    expect(document.activeElement).toBe(inside);
    const leftFor: (EventTarget | null)[] = [];
    const onFocusOut = (event: FocusEvent) => leftFor.push(event.relatedTarget);
    document.addEventListener('focusout', onFocusOut);
    const actEnv: unknown = Reflect.get(globalThis, 'IS_REACT_ACT_ENVIRONMENT');
    // React's own scheduling renders the close before the focus returns.
    Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', false);
    try {
      inside.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await new Promise(resolve => setTimeout(resolve, 50));
      const trigger = screen.getByTestId('drawer--trigger');
      expect(leftFor).toEqual([trigger]);
      expect(document.activeElement).toBe(trigger);
      expect(inside.isConnected).toBe(false);
    } finally {
      Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', actEnv);
      document.removeEventListener('focusout', onFocusOut);
    }
  });
});
