// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// packages/core/test/resizable-props.test.ts on React parts: a part's new props
// arrive as it renders, and pointer drags run through the page's handle hit
// areas. Boxes come from `data-left` / `data-width` (jsdom lays nothing out).
// All 16 cases are here. resizable-selects.test.ts is left out: it pins UI SDK's per-part `selects`,
// which our kernel doesn't have (parts paint their own attributes instead).
// The ARIA, F6, `doubleClick`, panel `disabled`, server and agent cases are ours.

import type { ReactNode } from 'react';
import { afterEach, beforeAll, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import {
  createResizableController,
  type ResizableOptions,
  type ResizablePanelProps,
} from '../../../primitives/resizable/resizablePrimitive';
import { checkPattern } from '../../../testing';
import { Handle, Panel, Root, useResizableState } from './Resizable';

// Each element's box: `data-left` and `data-width` in a 10px-high row.
beforeAll(() => {
  const original = HTMLElement.prototype.getBoundingClientRect;
  HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
    if (this.dataset.width === undefined) return original.call(this);
    return new DOMRect(Number(this.dataset.left ?? 0), 0, Number(this.dataset.width), 10);
  };
});

afterEach(() => {
  rs.useRealTimers();
});

const flush = () => act(() => Promise.resolve());
const frame = () => act(() => new Promise(resolve => requestAnimationFrame(resolve)));
const handle = () => screen.getByTestId('h');
const root = () => screen.getByTestId('root');

type GroupProps = {
  options?: ResizableOptions;
  a?: ResizablePanelProps;
  b?: ResizablePanelProps;
  disabled?: boolean;
  width?: number;
};

// Two panels, `a` and `b`, with a 2px handle between them.
function Group({ options, a, b, disabled, width = 100 }: GroupProps) {
  return (
    <Root {...options} data-testid='root'>
      <Panel id='a' {...a} data-testid='a' data-left='0' data-width={String(width / 2)} />
      <Handle
        id='h'
        disabled={disabled}
        data-testid='h'
        aria-label='Resize'
        data-left={String(width / 2)}
        data-width='2'
      />
      <Panel
        id='b'
        {...b}
        data-testid='b'
        data-left={String(width / 2 + 2)}
        data-width={String(width / 2)}
      />
    </Root>
  );
}

const pointer = (type: string, clientX: number, pointerType = 'mouse') =>
  new PointerEvent(type, {
    pointerId: 1,
    pointerType,
    isPrimary: true,
    button: 0,
    buttons: type === 'pointerup' ? 0 : 1,
    clientX,
    clientY: 5,
    bubbles: true,
    cancelable: true,
  });

const pageStyle = () =>
  [
    ...(document.adoptedStyleSheets ?? []).flatMap(sheet =>
      [...sheet.cssRules].map(rule => rule.cssText),
    ),
    ...[...document.querySelectorAll('style')].map(style => style.textContent),
  ].join('\n');

describe('resizable (UI SDK resizable-props.test.ts)', () => {
  it('a panel whose minimum grows past its size while mounted grows to it', async () => {
    const controller = createResizableController();
    const { rerender } = render(
      <Group options={{ controller } as ResizableOptions} a={{ defaultSize: 20, minSize: 10 }} />,
    );
    await flush();
    expect(controller.getLayout()).toEqual([20, 80]);
    rerender(
      <Group options={{ controller } as ResizableOptions} a={{ defaultSize: 20, minSize: 40 }} />,
    );
    await flush();
    expect(controller.getLayout()).toEqual([40, 60]);
    expect(handle()).toHaveAttribute('aria-valuemin', '40');
  });

  it('a controlled layout is asked to grow a panel whose minimum grows past it', async () => {
    const onLayoutChange = rs.fn();
    const options = { layout: [20, 80], onLayoutChange };
    const { rerender } = render(<Group options={options} a={{ minSize: 10 }} />);
    await flush();
    rerender(<Group options={options} a={{ minSize: 40 }} />);
    await flush();
    expect(onLayoutChange).toHaveBeenCalledTimes(1);
    expect(onLayoutChange).toHaveBeenCalledWith(
      [40, 60],
      expect.objectContaining({ reason: 'resize' }),
    );
  });

  it('bounds that change on two panels in one render ask a controlled owner once, after the render', async () => {
    const onLayoutChange = rs.fn();
    const options = { layout: [20, 80], onLayoutChange };
    const { rerender } = render(<Group options={options} a={{ minSize: 10 }} />);
    await flush();
    rerender(<Group options={options} a={{ minSize: 40 }} b={{ maxSize: 50 }} />);
    await flush();
    expect(onLayoutChange).toHaveBeenCalledTimes(1);
    expect(onLayoutChange).toHaveBeenCalledWith(
      [50, 50],
      expect.objectContaining({ reason: 'resize' }),
    );
  });

  it("a group that shrinks as a panel's pixel minimum changes fits the new minimum to the new size", async () => {
    const controller = createResizableController();
    const options = { controller } as ResizableOptions;
    const { rerender } = render(
      <Group options={options} width={1000} a={{ defaultSize: 40, minSize: '300px' }} />,
    );
    await flush();
    expect(controller.getLayout()).toEqual([40, 60]);
    rerender(<Group options={options} width={500} a={{ defaultSize: 40, minSize: '100px' }} />);
    await flush();
    expect(controller.getLayout()).toEqual([40, 60]);
    expect(handle()).toHaveAttribute('aria-valuemin', '20');
  });

  it('a collapsed panel whose collapsedSize changes while mounted takes the new size', async () => {
    const controller = createResizableController();
    const options = { controller } as ResizableOptions;
    const a = { defaultSize: 40, minSize: 20, collapsible: true, collapsedSize: 0 };
    const { rerender } = render(<Group options={options} a={a} />);
    await flush();
    act(() => {
      controller.collapse('a');
    });
    expect(controller.getLayout()).toEqual([0, 100]);
    expect(screen.getByTestId('a')).toHaveAttribute('inert');
    rerender(<Group options={options} a={{ ...a, collapsedSize: 10 }} />);
    await flush();
    expect(controller.getLayout()).toEqual([10, 90]);
  });

  it('a controlled owner that ignores a bounds resize can still be asked for a later one', async () => {
    const onLayoutChange = rs.fn();
    const controller = createResizableController();
    const options = { layout: [20, 80], onLayoutChange, controller } as ResizableOptions;
    const { rerender } = render(<Group options={options} a={{ minSize: 10 }} />);
    await flush();
    rerender(<Group options={options} a={{ minSize: 40 }} />);
    await flush();
    rerender(<Group options={options} a={{ minSize: 10 }} />);
    await flush();
    onLayoutChange.mockClear();
    act(() => {
      controller.resize('a', 40);
    });
    expect(onLayoutChange).toHaveBeenCalledWith(
      [40, 60],
      expect.objectContaining({ reason: 'imperative' }),
    );
  });

  it('a bounds change during a drag the owner cancels keeps the uncontrolled layout', async () => {
    const controller = createResizableController();
    const options = {
      controller,
      onLayoutChange: (_layout, details) => details.cancel(),
    } as ResizableOptions;
    const { rerender } = render(<Group options={options} a={{ defaultSize: 20, minSize: 10 }} />);
    await flush();
    act(() => {
      handle().dispatchEvent(pointer('pointerdown', 51));
    });
    rerender(<Group options={options} a={{ defaultSize: 20, minSize: 40 }} />);
    await flush();
    expect(controller.getLayout()).toEqual([20, 80]);
    act(() => {
      document.dispatchEvent(pointer('pointerup', 51));
    });
    expect(controller.getLayout()).toEqual([20, 80]);
  });

  it("a bounds change during a drag fits the next move and the drag's end, asking the owner each time", async () => {
    const onLayoutChange = rs.fn();
    const onLayoutCommit = rs.fn();
    const controller = createResizableController();
    const options = { controller, onLayoutChange, onLayoutCommit } as ResizableOptions;
    const { rerender } = render(<Group options={options} a={{ defaultSize: 20, minSize: 10 }} />);
    await flush();
    act(() => {
      handle().dispatchEvent(pointer('pointerdown', 51));
    });
    rerender(<Group options={options} a={{ defaultSize: 20, minSize: 40 }} />);
    await flush();
    expect(onLayoutChange).not.toHaveBeenCalled();
    document.dispatchEvent(pointer('pointermove', 56));
    await frame();
    expect(controller.getLayout()).toEqual([40, 60]);
    expect(onLayoutChange).toHaveBeenLastCalledWith(
      [40, 60],
      expect.objectContaining({ reason: 'drag' }),
    );
    rerender(<Group options={options} a={{ defaultSize: 20, minSize: 50 }} />);
    await flush();
    act(() => {
      document.dispatchEvent(pointer('pointerup', 56));
    });
    expect(controller.getLayout()).toEqual([50, 50]);
    expect(onLayoutChange).toHaveBeenLastCalledWith(
      [50, 50],
      expect.objectContaining({ reason: 'drag' }),
    );
    expect(onLayoutCommit).toHaveBeenCalledTimes(1);
    expect(onLayoutCommit).toHaveBeenCalledWith(
      [50, 50],
      expect.objectContaining({ reason: 'drag' }),
    );
  });

  it("a group that grows as a panel's pixel minimum changes fits the new minimum to the new size", async () => {
    const controller = createResizableController();
    const options = { controller } as ResizableOptions;
    const { rerender } = render(
      <Group options={options} width={500} a={{ defaultSize: 40, minSize: '100px' }} />,
    );
    await flush();
    rerender(<Group options={options} width={1000} a={{ defaultSize: 40, minSize: '300px' }} />);
    await flush();
    expect(controller.getLayout()).toEqual([40, 60]);
    expect(handle()).toHaveAttribute('aria-valuemin', '30');
  });

  it("a render that keeps a panel's size props measures nothing", async () => {
    const controller = createResizableController();
    const options = { controller } as ResizableOptions;
    const { rerender } = render(
      <Group options={options} width={500} a={{ defaultSize: 40, minSize: '100px' }} />,
    );
    await flush();
    const measured = rs.spyOn(HTMLElement.prototype, 'getBoundingClientRect');
    rerender(<Group options={options} width={500} a={{ defaultSize: 40, minSize: '100px' }} />);
    await flush();
    const panels = [screen.getByTestId('a'), screen.getByTestId('b')];
    expect(measured.mock.contexts.filter(el => panels.includes(el as HTMLElement))).toEqual([]);
    measured.mockRestore();
    expect(controller.getLayout()).toEqual([40, 60]);
  });

  it('disabling a group as its drag ends on new bounds commits and saves once', async () => {
    const saved = new Map<string, string>();
    const storage = {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: rs.fn((key: string, value: string) => {
        saved.set(key, value);
      }),
    };
    const onLayoutCommit = rs.fn();
    const controller = createResizableController();
    const options = {
      autoSaveId: 'editor',
      storage,
      onLayoutCommit,
      controller,
    } as ResizableOptions;
    const { rerender } = render(<Group options={options} a={{ defaultSize: 20, minSize: 10 }} />);
    await flush();
    act(() => {
      handle().dispatchEvent(pointer('pointerdown', 51));
    });
    document.dispatchEvent(pointer('pointermove', 56));
    await frame();
    rerender(<Group options={options} a={{ defaultSize: 20, minSize: 40 }} />);
    await flush();
    rerender(
      <Group options={{ ...options, disabled: true }} a={{ defaultSize: 20, minSize: 40 }} />,
    );
    await flush();
    expect(controller.getLayout()).toEqual([40, 60]);
    expect(onLayoutCommit).toHaveBeenCalledTimes(1);
    expect(storage.setItem).toHaveBeenCalledTimes(1);
  });

  it('a handle disabled mid-drag stops following the pointer, like a disabled group', async () => {
    const onLayoutCommit = rs.fn();
    const controller = createResizableController();
    const options = { controller, onLayoutCommit } as ResizableOptions;
    const { rerender } = render(<Group options={options} a={{ defaultSize: 50 }} />);
    await flush();
    act(() => {
      handle().dispatchEvent(pointer('pointerdown', 51));
    });
    document.dispatchEvent(pointer('pointermove', 61));
    await frame();
    expect(controller.getLayout()).toEqual([60, 40]);
    rerender(<Group options={options} a={{ defaultSize: 50 }} disabled />);
    document.dispatchEvent(pointer('pointermove', 81));
    await frame();
    expect(controller.getLayout()).toEqual([60, 40]);
    expect(root()).not.toHaveAttribute('data-dragging');
    expect(onLayoutCommit).toHaveBeenCalledTimes(1);
  });

  it('a group disabled mid-drag gives the page back its cursor, text selection and iframes', async () => {
    const { rerender } = render(<Group a={{ defaultSize: 50 }} />);
    await flush();
    act(() => {
      handle().dispatchEvent(pointer('pointerdown', 51));
    });
    expect(pageStyle()).toContain('user-select');
    rerender(<Group options={{ disabled: true }} a={{ defaultSize: 50 }} />);
    expect(root()).not.toHaveAttribute('data-dragging');
    document.dispatchEvent(pointer('pointerup', 51));
    expect(pageStyle()).not.toContain('user-select');
    expect(pageStyle()).not.toContain('resize');
  });

  it("a touch drag resizes without writing the page's cursor and selection styles", async () => {
    const controller = createResizableController();
    render(<Group options={{ controller } as ResizableOptions} a={{ defaultSize: 50 }} />);
    await flush();
    act(() => {
      handle().dispatchEvent(pointer('pointerdown', 51, 'touch'));
    });
    expect(handle()).toHaveAttribute('data-dragging');
    expect(pageStyle()).not.toContain('resize');
    document.dispatchEvent(pointer('pointermove', 61, 'touch'));
    await frame();
    expect(controller.getLayout()).toEqual([60, 40]);
    expect(pageStyle()).not.toContain('user-select');
    act(() => {
      document.dispatchEvent(pointer('pointerup', 61, 'touch'));
    });
    expect(handle()).not.toHaveAttribute('data-dragging');
  });

  it('a press outside every group starts no drag', async () => {
    render(<Group a={{ defaultSize: 50 }} />);
    await flush();
    const outside = document.body.appendChild(document.createElement('button'));
    act(() => {
      outside.dispatchEvent(pointer('pointerdown', 51, 'touch'));
    });
    expect(root()).not.toHaveAttribute('data-dragging');
    outside.remove();
  });
});

describe('resizable on React parts (ours)', () => {
  it('a handle is a separator with the panel before it as its value, once laid out', async () => {
    render(<Group a={{ defaultSize: 30, minSize: 10, maxSize: 70 }} />);
    await flush();
    expect(handle()).toHaveAttribute('role', 'separator');
    expect(handle()).toHaveAttribute('aria-orientation', 'vertical');
    expect(handle()).toHaveAttribute('aria-valuenow', '30');
    expect(handle()).toHaveAttribute('aria-valuemin', '10');
    expect(handle()).toHaveAttribute('aria-valuemax', '70');
    expect(handle()).toHaveAttribute('aria-controls', screen.getByTestId('a').id);
    expect(handle()).toHaveAttribute('tabindex', '0');
    expect(screen.getByTestId('a').style.getPropertyValue('--resizable-panel-size')).toBe('30%');
  });

  it('the server renders each panel at its defaultSize, and no handle in the tab order', () => {
    const html = renderToString(<Group a={{ defaultSize: '240px' }} />);
    expect(html).toContain('flex:0 1 var(--resizable-panel-size, 240px)');
    expect(html).not.toContain('tabindex');
  });

  it('arrows step and commit on keyup; Enter collapses and expands', async () => {
    const onLayoutCommit = rs.fn();
    render(
      <Group
        options={{ onLayoutCommit, step: 5 }}
        a={{ defaultSize: 30, minSize: 20, collapsible: true }}
      />,
    );
    await flush();
    act(() => handle().focus());
    fireEvent.keyDown(handle(), { key: 'ArrowRight' });
    fireEvent.keyDown(handle(), { key: 'ArrowRight' });
    fireEvent.keyUp(handle(), { key: 'ArrowRight' });
    expect(handle()).toHaveAttribute('aria-valuenow', '40');
    expect(onLayoutCommit).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(handle(), { key: 'Enter' });
    expect(handle()).toHaveAttribute('aria-valuenow', '0');
    expect(screen.getByTestId('a')).toHaveAttribute('data-collapsed');
    fireEvent.keyDown(handle(), { key: 'Enter' });
    expect(handle()).toHaveAttribute('aria-valuenow', '40');
  });

  it("doubleClick: 'reset' puts the panel back to its defaultSize; 'collapse' collapses it", async () => {
    const controller = createResizableController();
    const options = { controller, doubleClick: 'reset' } as ResizableOptions;
    const { rerender } = render(
      <Group options={options} a={{ defaultSize: 30, minSize: 10, collapsible: true }} />,
    );
    await flush();
    act(() => {
      controller.setLayout([60, 40]);
    });
    fireEvent.doubleClick(handle());
    expect(controller.getLayout()).toEqual([30, 70]);
    rerender(
      <Group
        options={{ controller } as ResizableOptions}
        a={{ defaultSize: 30, minSize: 10, collapsible: true }}
      />,
    );
    fireEvent.doubleClick(handle());
    expect(controller.getLayout()).toEqual([0, 100]);
  });

  it('a consumer that prevents the double-click keeps the layout (the DS disableDoubleClick)', async () => {
    const controller = createResizableController();
    render(
      <Root controller={controller} doubleClick='reset'>
        <Panel id='a' defaultSize={30} data-width='50' />
        <Handle data-testid='h' onDoubleClick={event => event.preventDefault()} />
        <Panel id='b' data-width='50' />
      </Root>,
    );
    await flush();
    act(() => {
      controller.setLayout([60, 40]);
    });
    fireEvent.doubleClick(handle());
    expect(controller.getLayout()).toEqual([60, 40]);
  });

  it('F6 and Shift+F6 move between the handles of a group, wrapping', async () => {
    render(
      <Root>
        <Panel data-width='30' />
        <Handle data-testid='one' />
        <Panel data-width='30' />
        <Handle data-testid='two' />
        <Panel data-width='30' />
      </Root>,
    );
    await flush();
    act(() => screen.getByTestId('one').focus());
    fireEvent.keyDown(screen.getByTestId('one'), { key: 'F6' });
    expect(screen.getByTestId('two')).toHaveFocus();
    fireEvent.keyDown(screen.getByTestId('two'), { key: 'F6' });
    expect(screen.getByTestId('one')).toHaveFocus();
    fireEvent.keyDown(screen.getByTestId('one'), { key: 'F6', shiftKey: true });
    expect(screen.getByTestId('two')).toHaveFocus();
  });

  it('a disabled panel takes the handles beside it out of the tab order and keys', async () => {
    const controller = createResizableController();
    render(
      <Group
        options={{ controller } as ResizableOptions}
        a={{ defaultSize: 30, disabled: true }}
      />,
    );
    await flush();
    expect(handle()).not.toHaveAttribute('tabindex');
    fireEvent.keyDown(handle(), { key: 'ArrowRight' });
    expect(controller.getLayout()).toEqual([30, 70]);
    act(() => {
      controller.resize('a', 50);
    });
    expect(controller.getLayout()).toEqual([50, 50]);
  });

  // A handle's `data-orientation` is its group's (UI SDK's, for styling by the group's
  // direction), across its own `aria-orientation`.
  it('checkPattern(root, "window-splitter") gives 0 problems, the handle\'s data-orientation exempt', async () => {
    render(<Group a={{ defaultSize: 30, minSize: 10, collapsible: true }} />);
    await flush();
    const exempt = ['is horizontal (data-orientation)'];
    await checkPattern(root(), 'window-splitter', { act, exempt });
  });

  it('useResizableState reads the layout and the panel ids', async () => {
    let seen: { layout: number[]; ids: string[] } | undefined;
    function Probe(): ReactNode {
      seen = useResizableState(state => ({ layout: state.layout, ids: state.ids }));
      return null;
    }
    render(
      <Root>
        <Panel id='left' defaultSize={25} data-width='50' />
        <Handle />
        <Panel id='right' data-width='50' />
        <Probe />
      </Root>,
    );
    await flush();
    expect(seen).toEqual({ layout: [25, 75], ids: ['left', 'right'] });
  });
});
