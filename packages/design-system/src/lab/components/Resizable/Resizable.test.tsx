// The lab Resizable against the DS one. The DS folder has no tests, and react-resizable-panels
// throws on keys in jsdom (it lays out nothing), so the DS oracle is a browser recon of the DS
// stories (`DS_RECON`, recorded by the scratch script that drives `layout-resizable--*` and then
// `behaviors-components-resizable--*` scoped to the lab half: both print the same numbers, except
// `aria-valuenow` after a pointer drag, which rrp leaves unrounded). Here the lab twin replays
// each recorded step in jsdom, with boxes from `data-width`. Look parity renders both (no layout
// needed for classes and attributes).

import { createRef } from 'react';

import { afterEach, beforeAll, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';

import type {
  ResizablePanelGroupProps as DsGroupProps,
  ResizableHandleProps as DsHandleProps,
  ResizablePanelProps as DsPanelProps,
} from '../../../components/Resizable';
import * as DsIndex from '../../../components/Resizable';
import { defined } from '../../testing/dom';
import { lookParity } from '../../testing/lookParity';
import type { Equals } from '../../testing/typeEquals';
import * as LabIndex from './index';
import {
  ResizableHandle,
  type ResizableHandleProps,
  ResizablePanel,
  ResizablePanelGroup,
  type ResizablePanelGroupProps,
  type ResizablePanelProps,
} from './index';
import { toSize } from './parts';

// What the DS separators said in a browser (components/Resizable stories; 600 px wide groups).
const DS_RECON = {
  horizontal: {
    initial: { now: '50', min: '0', max: '100', orient: 'vertical', tab: '0' },
    right: '55',
    shiftRight: '60',
    left: '55',
    up: '55',
    home: '0',
    end: '100',
    enter: '100',
    dblclickFromEnd: '50',
  },
  vertical: { orient: 'horizontal', down: '55', right: '55' },
  three: {
    initial: [
      ['25', '0', '100'],
      ['50', '0', '75'],
    ],
    f6: 1,
    f6again: 0,
    shiftF6: 1,
  },
  collapsible: {
    initial: '30',
    enter: '0',
    enterAgain: '30',
    home: '0',
    rights: ['15', '20', '25'],
    lefts: ['20', '15', '0'],
    dblclickReset: '30',
  },
  constraints: { initial: ['40', '20', '60'], home: '20', end: '60' },
};

// Panels get their box from `data-width` (jsdom lays nothing out).
beforeAll(() => {
  const original = HTMLElement.prototype.getBoundingClientRect;
  HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
    if (this.dataset.width === undefined) return original.call(this);
    return new DOMRect(0, 0, Number(this.dataset.width), 100);
  };
});

afterEach(() => {
  localStorage.clear();
});

const flush = () => act(() => Promise.resolve());
const separators = () => screen.getAllByRole('separator');
const separator = () => defined(separators()[0], 'the first separator');
const now = (el = separator()) => el.getAttribute('aria-valuenow');
const press = (key: string, init: { shiftKey?: boolean } = {}, el = separator()) => {
  fireEvent.keyDown(el, { key, ...init });
  fireEvent.keyUp(el, { key, ...init });
  return now(el);
};

const Two = (props: {
  group?: Partial<ResizablePanelGroupProps>;
  a?: Partial<ResizablePanelProps>;
  b?: Partial<ResizablePanelProps>;
  handle?: Partial<ResizableHandleProps>;
}) => (
  <ResizablePanelGroup {...props.group}>
    <ResizablePanel id='a' defaultSize='50%' data-width='300' {...props.a} />
    <ResizableHandle {...props.handle} />
    <ResizablePanel id='b' defaultSize='50%' data-width='300' {...props.b} />
  </ResizablePanelGroup>
);

describe('DS oracle (browser recon of components/Resizable)', () => {
  it('Horizontal: a focusable vertical separator; arrows step 5 % with or without Shift', async () => {
    render(<Two />);
    await flush();
    const { initial } = DS_RECON.horizontal;
    expect(now()).toBe(initial.now);
    expect(separator()).toHaveAttribute('aria-valuemin', initial.min);
    expect(separator()).toHaveAttribute('aria-valuemax', initial.max);
    expect(separator()).toHaveAttribute('aria-orientation', initial.orient);
    expect(separator()).toHaveAttribute('tabindex', initial.tab);
    expect(separator()).toHaveAttribute('aria-controls', screen.getByTestId('a').id);
    expect(press('ArrowRight')).toBe(DS_RECON.horizontal.right);
    expect(press('ArrowRight', { shiftKey: true })).toBe(DS_RECON.horizontal.shiftRight);
    expect(press('ArrowLeft')).toBe(DS_RECON.horizontal.left);
    expect(press('ArrowUp')).toBe(DS_RECON.horizontal.up);
    expect(press('Home')).toBe(DS_RECON.horizontal.home);
    expect(press('End')).toBe(DS_RECON.horizontal.end);
    // Neither panel can collapse: Enter does nothing.
    expect(press('Enter')).toBe(DS_RECON.horizontal.enter);
    fireEvent.doubleClick(separator());
    expect(now()).toBe(DS_RECON.horizontal.dblclickFromEnd);
  });

  it('Vertical: a horizontal separator that ArrowDown moves and ArrowRight leaves', async () => {
    render(<Two group={{ orientation: 'vertical' }} />);
    await flush();
    expect(separator()).toHaveAttribute('aria-orientation', DS_RECON.vertical.orient);
    expect(press('ArrowDown')).toBe(DS_RECON.vertical.down);
    expect(press('ArrowRight')).toBe(DS_RECON.vertical.right);
  });

  it('ThreePanels: each handle bounded by what the panels can give; F6 / Shift+F6 cycle', async () => {
    render(
      <ResizablePanelGroup>
        <ResizablePanel id='left' defaultSize='25%' data-width='150' />
        <ResizableHandle />
        <ResizablePanel id='center' defaultSize='50%' data-width='300' />
        <ResizableHandle />
        <ResizablePanel id='right' defaultSize='25%' data-width='150' />
      </ResizablePanelGroup>,
    );
    await flush();
    expect(
      separators().map(el =>
        ['aria-valuenow', 'aria-valuemin', 'aria-valuemax'].map(name => el.getAttribute(name)),
      ),
    ).toEqual(DS_RECON.three.initial);
    const focused = () => separators().findIndex(el => el === document.activeElement);
    act(() => separator().focus());
    fireEvent.keyDown(separator(), { key: 'F6' });
    expect(focused()).toBe(DS_RECON.three.f6);
    fireEvent.keyDown(defined(document.activeElement, 'the focus'), { key: 'F6' });
    expect(focused()).toBe(DS_RECON.three.f6again);
    fireEvent.keyDown(defined(document.activeElement, 'the focus'), { key: 'F6', shiftKey: true });
    expect(focused()).toBe(DS_RECON.three.shiftF6);
  });

  it('Collapsible: Enter collapses and restores; a key past the minimum collapses, one out opens; a double-click resets', async () => {
    render(
      <Two
        a={{ defaultSize: '30%', collapsible: true, minSize: '15%', collapsedSize: '0%' }}
        b={{ defaultSize: '70%' }}
      />,
    );
    await flush();
    const r = DS_RECON.collapsible;
    expect(now()).toBe(r.initial);
    expect(press('Enter')).toBe(r.enter);
    expect(press('Enter')).toBe(r.enterAgain);
    expect(press('Home')).toBe(r.home);
    expect(r.rights.map(() => press('ArrowRight'))).toEqual(r.rights);
    expect(r.lefts.map(() => press('ArrowLeft'))).toEqual(r.lefts);
    press('End');
    fireEvent.doubleClick(separator());
    expect(now()).toBe(r.dblclickReset);
  });

  it('WithConstraints: the separator reads the bounds, and Home / End stop at them', async () => {
    render(
      <Two a={{ defaultSize: '40%', minSize: '20%', maxSize: '60%' }} b={{ defaultSize: '60%' }} />,
    );
    await flush();
    const r = DS_RECON.constraints;
    expect(
      ['aria-valuenow', 'aria-valuemin', 'aria-valuemax'].map(name =>
        separator().getAttribute(name),
      ),
    ).toEqual(r.initial);
    expect(press('Home')).toBe(r.home);
    expect(press('End')).toBe(r.end);
  });

  it('a number is pixels, as in rrp: 150 of 600 px is 25 %', async () => {
    render(<Two a={{ defaultSize: 150 }} b={{ defaultSize: undefined }} />);
    await flush();
    expect(now()).toBe('25');
  });

  it('disableDoubleClick and a disabled handle keep the layout', async () => {
    const { rerender } = render(<Two />);
    await flush();
    press('End');
    rerender(<Two handle={{ disableDoubleClick: true }} />);
    fireEvent.doubleClick(separator());
    expect(now()).toBe('100');
    rerender(<Two handle={{ disabled: true }} />);
    expect(separator()).toHaveAttribute('data-separator', 'disabled');
    expect(separator()).not.toHaveAttribute('tabindex');
    expect(press('Home')).toBe('100');
  });
});

describe('the DS API on the primitive', () => {
  it('onLayoutChange and onLayoutChanged get maps by panel id; a key is a user interaction', async () => {
    const onLayoutChange = rs.fn();
    const onLayoutChanged = rs.fn();
    render(<Two group={{ onLayoutChange, onLayoutChanged }} />);
    await flush();
    press('ArrowRight');
    expect(onLayoutChange).toHaveBeenLastCalledWith({ a: 55, b: 45 });
    expect(onLayoutChanged).toHaveBeenCalledWith({ a: 55, b: 45 }, { isUserInteraction: true });
  });

  it('groupRef reads and sets the layout as a map; setLayout is no user interaction', async () => {
    const groupRef = createRef<{
      getLayout: () => Record<string, number>;
      setLayout: (layout: Record<string, number>) => Record<string, number>;
    }>();
    const onLayoutChanged = rs.fn();
    render(<Two group={{ groupRef, onLayoutChanged }} />);
    await flush();
    expect(groupRef.current?.getLayout()).toEqual({ a: 50, b: 50 });
    act(() => {
      expect(groupRef.current?.setLayout({ a: 30, b: 70 })).toEqual({ a: 30, b: 70 });
    });
    expect(now()).toBe('30');
    expect(onLayoutChanged).toHaveBeenCalledWith({ a: 30, b: 70 }, { isUserInteraction: false });
  });

  it('defaultLayout wins over the panels’ defaultSize', async () => {
    render(<Two group={{ defaultLayout: { a: 20, b: 80 } }} />);
    await flush();
    expect(now()).toBe('20');
  });

  it('panelRef collapses, expands, resizes (a number is pixels) and reads the size', async () => {
    const ref = createRef<{
      collapse: () => void;
      expand: () => void;
      isCollapsed: () => boolean;
      resize: (size: number | string) => void;
      getSize: () => { asPercentage: number; inPixels: number };
    }>();
    const onResize = rs.fn();
    render(<Two a={{ panelRef: ref, collapsible: true, minSize: '10%', onResize }} />);
    await flush();
    expect(onResize).toHaveBeenCalledWith({ asPercentage: 50, inPixels: 300 }, 'a', undefined);
    act(() => ref.current?.collapse());
    expect(ref.current?.isCollapsed()).toBe(true);
    act(() => ref.current?.expand());
    expect(now()).toBe('50');
    act(() => ref.current?.resize(120));
    expect(now()).toBe('20');
    expect(ref.current?.getSize()).toEqual({ asPercentage: 20, inPixels: 120 });
  });

  it('autoSaveId saves the layout once an interaction ends and restores it (rrp v4 never saved)', async () => {
    const { unmount } = render(<Two group={{ autoSaveId: 'split' }} />);
    await flush();
    press('ArrowRight');
    unmount();
    render(<Two group={{ autoSaveId: 'split' }} />);
    await flush();
    expect(now()).toBe('55');
  });

  it('the data-testid cascades to panels and handles; analytics attributes land on each part', async () => {
    render(
      <ResizablePanelGroup data-testid='split' data-analytics-id='split-view'>
        <ResizablePanel id='a' data-width='300' data-analytics-id='left' />
        <ResizableHandle data-analytics-id='splitter' />
        <ResizablePanel id='b' data-width='300' />
      </ResizablePanelGroup>,
    );
    await flush();
    expect(screen.getByTestId('split')).toHaveAttribute('data-analytics-id', 'split-view');
    expect(screen.getByTestId('split--handle')).toHaveAttribute('data-analytics-id', 'splitter');
    expect(screen.getAllByTestId('split--panel')[0]).toHaveAttribute('data-analytics-id', 'left');
  });

  it('a panel without a test id takes its id as one, as rrp did', async () => {
    render(<Two />);
    await flush();
    expect(screen.getByTestId('a')).toHaveAttribute('data-slot', 'resizable-panel');
  });

  it('className lands on the panel’s inner box, which scrolls', async () => {
    render(<Two a={{ className: 'p-8' }} />);
    await flush();
    const inner = screen.getByTestId('a').firstElementChild;
    expect(inner).toHaveClass('p-8', 'overflow-auto');
  });
});

describe('look parity with components/Resizable', () => {
  const tree = (
    Group: typeof ResizablePanelGroup,
    Panel: typeof ResizablePanel,
    Handle: typeof ResizableHandle,
    orientation: 'horizontal' | 'vertical',
  ) => (
    <Group orientation={orientation} className='rounded-8'>
      <Panel id='a' defaultSize='50%'>
        A
      </Panel>
      <Handle />
      <Panel id='b' defaultSize='50%'>
        B
      </Panel>
    </Group>
  );
  for (const orientation of ['horizontal', 'vertical'] as const) {
    it(orientation, async () => {
      expect(
        await lookParity(
          tree(ResizablePanelGroup, ResizablePanel, ResizableHandle, orientation),
          tree(
            DsIndex.ResizablePanelGroup,
            DsIndex.ResizablePanel,
            DsIndex.ResizableHandle,
            orientation,
          ),
          {
            // The primitive's state attributes, which rrp lacks; the DS class reads none of them.
            labOnlyAttrs: {
              'resizable-panel-group': ['data-orientation'],
              'resizable-panel': ['data-orientation'],
              'resizable-handle': ['data-orientation'],
            },
            // The group's and the panel's layout boxes: rrp writes them as inline styles.
            labOnlyClasses: {
              'resizable-panel-group': 'h-full w-full overflow-hidden',
              'resizable-panel': 'flex',
            },
          },
        ),
      ).toBe('');
    });
  }

  // rrp renders these attributes in jsdom (it lays nothing out, so no keys there).
  it('data-separator and the panel’s data-disabled match rrp for a disabled group, handle and panel', async () => {
    for (const variant of ['group', 'handle', 'panel']) {
      const read = async (
        Group: typeof ResizablePanelGroup,
        Panel: typeof ResizablePanel,
        Handle: typeof ResizableHandle,
      ) => {
        const { container, unmount } = render(
          <Group disabled={variant === 'group'}>
            <Panel id='a' data-testid='panel-a' defaultSize='50%' disabled={variant === 'panel'} />
            <Handle disabled={variant === 'handle'} />
            <Panel id='b' defaultSize='50%' />
          </Group>,
        );
        await flush();
        const handle = container.querySelector('[role=separator]');
        const panel = container.querySelector('[data-testid=panel-a]');
        const seen = [handle?.getAttribute('data-separator'), panel?.getAttribute('data-disabled')];
        unmount();
        return seen;
      };
      expect(await read(ResizablePanelGroup, ResizablePanel, ResizableHandle)).toEqual(
        await read(DsIndex.ResizablePanelGroup, DsIndex.ResizablePanel, DsIndex.ResizableHandle),
      );
    }
  });
});

describe('Public API', () => {
  it('exports what the DS index exports, with the same props', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    const group: Equals<ResizablePanelGroupProps, DsGroupProps> = true;
    const panel: Equals<ResizablePanelProps, DsPanelProps> = true;
    const handle: Equals<ResizableHandleProps, DsHandleProps> = true;
    expect([group, panel, handle]).toEqual([true, true, true]);
  });
});

describe('toSize', () => {
  it('a number is pixels, a unit stays, no unit is the kernel percent, unreadable stays NaN', () => {
    expect([240, '30%', ' 2rem ', '50', undefined].map(toSize)).toEqual([
      '240px',
      '30%',
      '2rem',
      50,
      undefined,
    ]);
    expect(toSize('wide')).toBeNaN();
  });
});
