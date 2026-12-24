// components/Drawer/Drawer.test.tsx ported onto the lab Drawer, every case by test id, plus the
// Drawer.e2e.ts interactions that run in jsdom and the lab-only cases (width triad, resize
// contract, veto, nesting, types, exports, pattern, look). Replaced DS cases:
// - "fires onEscapeKeyDown" / "fires onInteractOutside" (`:178-232`) → `onOpenChange` details with
//   `reason` `escape-key` / `outside-press` / `focus-out`, the event, and `details.cancel()` (#4);
// - "fires onResizeStart … onResizeEnd" (`:250-285`) → `onResizeStart({ event })` and the root
//   `onWidthCommit(width, details)` (#3);
// - "lets only a React-ancestor layer dismiss a Drawer" (`:478-505`, `keepOpenUnlessAncestorCloses`)
//   → "only a logical child closes with its parent" (R149: the kernel cascade);
// - "focus inside an exiting dialog layer" (`:553`, a fake `[data-scope=dialog]` node) → a content
//   the kernel holds as exiting (`holdExiting`, R152).
// Drawer.e2e.ts backdrop retry (`:201-214`) is not ported: the lab listens from open (R151).
// "Exit complete" (`:767-1013`): the backdrop is found by its test id, not zag's
// `[data-scope=dialog][data-part=backdrop]`; the hidden-tab case is not ported (zag's own branch:
// the kernel has none, a hidden tab runs no animation); the Dialog half of the overlay-off case is
// in lab/components/Dialog/Dialog.test.tsx. The overlay-off case adds a lab-only check that the backdrop still
// fades (the lab exit would end early, not hang).

import { type FC, type ReactElement, type ReactNode, useEffect, useState } from 'react';

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import type { ChangeSource } from '@wallarm-org/behaviors';
import { drawer, holdExiting } from '@wallarm-org/behaviors';
import { checkPattern } from '@wallarm-org/behaviors/testing';

import { AgentItem, AvatarContent, AvatarName } from '../../../components/Avatar';
import { Badge } from '../../../components/Badge';
import { Button } from '../../../components/Button';
import * as DsIndex from '../../../components/Drawer';
import { drawerPositionerVariants } from '../../../components/Drawer/classes';
import type { DrawerProps as DsDrawerProps } from '../../../components/Drawer/Drawer';
import * as DsStories from '../../../components/Drawer/Drawer.stories';
import type { DrawerResizeHandleProps as DsResizeHandleProps } from '../../../components/Drawer/DrawerResizeHandle';
import { Overlay } from '../../../components/Overlay';
import { HStack } from '../../../components/Stack';
import { Switch as DsSwitch, SwitchControl, SwitchLabel } from '../../../components/Switch';
import {
  Tabs as DsTabs,
  TabsContent as DsTabsContent,
  TabsList as DsTabsList,
  TabsTrigger as DsTabsTrigger,
} from '../../../components/Tabs';
import { Text } from '../../../components/Text';
import { defined } from '../../testing/dom';
import { lookParity } from '../../testing/lookParity';
import { scrollAreaParity } from '../../testing/scrollAreaParity';
import type { Equals, HasKey } from '../../testing/typeEquals';
import { Dialog, DialogBody, DialogContent, DialogTrigger } from '../Dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../DropdownMenu';
import {
  createListCollection,
  Select,
  SelectButton,
  SelectContent,
  SelectOption,
  SelectOptionText,
  SelectPositioner,
} from '../Select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../Tabs';
import * as LabStories from './Drawer.stories';
import type {
  DrawerBodyProps,
  DrawerCloseProps,
  DrawerContentProps,
  DrawerDescriptionProps,
  DrawerFooterControlsProps,
  DrawerFooterProps,
  DrawerHeaderProps,
  DrawerOpenChangeDetails,
  DrawerOpenChangeReason,
  DrawerProps,
  DrawerResizeHandleProps,
  DrawerResizeStartDetails,
  DrawerTitleProps,
  DrawerTriggerProps,
  DrawerWidthChangeDetails,
  DrawerWidthChangeReason,
  DrawerWidthCommitDetails,
  DrawerWidthCommitReason,
} from './index';
import * as LabIndex from './index';
import {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerFooterControls,
  DrawerHeader,
  DrawerResizeHandle,
  DrawerTitle,
  DrawerTrigger,
} from './index';

const frame = () => act(() => new Promise(resolve => requestAnimationFrame(resolve)));
const frames = async (n = 2) => {
  for (let i = 0; i < n; i++) await frame();
};
const flush = async () => {
  await frames(2);
  await act(() => new Promise(resolve => setTimeout(resolve, 0)));
};

function pointer(type: string, target: Element, pointerType = 'mouse') {
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, composed: true, pointerType, button: 0 }),
  );
}
// A mouse press: the layers dismiss a frame after pointerdown.
async function press(target: Element) {
  act(() => {
    pointer('pointerdown', target);
    pointer('pointerup', target);
    fireEvent.click(target);
  });
  await flush();
}
async function pressEscape() {
  act(() => {
    (document.activeElement ?? document.body).dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );
  });
  await flush();
}

const byId = (id: string) => screen.queryByTestId(id);

const pageClean = () => {
  expect(document.querySelectorAll('[inert]')).toHaveLength(0);
  expect(document.documentElement.style.overflow).toBe('');
  expect(document.body.style.overflow).toBe('');
  expect(document.documentElement.style.getPropertyValue('--scrollbar-width')).toBe('');
};

// Unmounted first (before RTL's own cleanup): an open drawer leaves nothing behind.
afterEach(() => {
  cleanup();
  pageClean();
});

const Basic: FC<Omit<DrawerProps, 'children'> & { handle?: boolean }> = ({
  handle = false,
  ...props
}) => (
  <Drawer data-testid='drawer' {...props}>
    <DrawerTrigger>Open</DrawerTrigger>
    <DrawerContent>
      {handle && <DrawerResizeHandle />}
      <DrawerHeader>
        <DrawerTitle>Title</DrawerTitle>
      </DrawerHeader>
      <DrawerBody>Body</DrawerBody>
      <DrawerFooter>
        <DrawerClose asChild>
          <Button data-testid='cancel'>Cancel</Button>
        </DrawerClose>
      </DrawerFooter>
    </DrawerContent>
  </Drawer>
);

async function open(id = 'drawer') {
  fireEvent.click(screen.getByTestId(`${id}--trigger`));
  await flush();
}

// jsdom has no layout: the content measures `width` px at the drag's start.
const measure = (el: HTMLElement, width: number) =>
  Object.defineProperty(el, 'offsetWidth', { configurable: true, value: width });

// A mouse drag on the handle from x to each of `xs`, one frame per move, then the release.
async function dragHandle(handle: Element, from: number, xs: number[]) {
  act(() => {
    fireEvent.mouseDown(handle, { clientX: from });
  });
  for (const x of xs) {
    act(() => {
      fireEvent.mouseMove(document, { clientX: x });
    });
    await frame();
  }
  act(() => {
    fireEvent.mouseUp(document, { clientX: xs.at(-1) ?? from });
  });
  await flush();
}

describe('Attribute pass-through', () => {
  it('forwards consumer attributes to the DrawerContent element', async () => {
    render(
      <Drawer open data-testid='drawer'>
        <DrawerContent
          aria-describedby='custom-desc'
          data-analytics-id='DRAWER_CONTENT'
          className='custom-class'
        >
          <DrawerHeader>
            <DrawerTitle>Title</DrawerTitle>
          </DrawerHeader>
          <DrawerBody>Body</DrawerBody>
        </DrawerContent>
      </Drawer>,
    );
    await flush();
    const content = screen.getByTestId('drawer--content');
    expect(content).toHaveAttribute('data-analytics-id', 'DRAWER_CONTENT');
    expect(content).toHaveAttribute('aria-describedby', 'custom-desc');
    expect(content).toHaveClass('custom-class');
    expect(content).toHaveAttribute('role', 'dialog');
    expect(content).toHaveAttribute('data-slot', 'drawer-content');
  });

  it('forwards data-analytics-id and -props to the DrawerTrigger <button>', () => {
    const payload = JSON.stringify({ feature: 'host', action: 'open' });
    render(
      <Drawer>
        <DrawerTrigger
          data-testid='trigger'
          data-analytics-id='OPEN_DRAWER'
          data-analytics-props={payload}
        >
          Open
        </DrawerTrigger>
        <DrawerContent>
          <DrawerBody>Body</DrawerBody>
        </DrawerContent>
      </Drawer>,
    );
    const trigger = screen.getByTestId('trigger');
    expect(trigger.tagName).toBe('BUTTON');
    expect(trigger).toHaveAttribute('data-analytics-id', 'OPEN_DRAWER');
    expect(trigger).toHaveAttribute('data-analytics-props', payload);
  });

  it('forwards data-analytics-id to the default DrawerClose icon <button>', async () => {
    render(
      <Drawer open>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Title</DrawerTitle>
            <DrawerClose data-testid='close' data-analytics-id='CLOSE_DRAWER' />
          </DrawerHeader>
          <DrawerBody>Body</DrawerBody>
        </DrawerContent>
      </Drawer>,
    );
    await flush();
    const close = screen.getByTestId('close');
    expect(close.tagName).toBe('BUTTON');
    expect(close).toHaveAttribute('data-analytics-id', 'CLOSE_DRAWER');
    expect(close).toHaveAttribute('aria-label', 'Close drawer');
  });

  it('preserves analytics on the cancel button via DrawerClose asChild', async () => {
    render(
      <Drawer open>
        <DrawerContent>
          <DrawerBody>Body</DrawerBody>
          <DrawerFooter>
            <DrawerClose asChild>
              <Button data-testid='cancel' data-analytics-id='CANCEL_DRAWER'>
                Cancel
              </Button>
            </DrawerClose>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>,
    );
    await flush();
    const cancel = screen.getByTestId('cancel');
    expect(cancel.tagName).toBe('BUTTON');
    expect(cancel).toHaveAttribute('data-analytics-id', 'CANCEL_DRAWER');
  });

  it('forwards data-analytics-id to the resize-handle <button>, named "Resize" (O1)', async () => {
    render(
      <Drawer open>
        <DrawerContent>
          <DrawerResizeHandle data-testid='resize' data-analytics-id='DRAWER_RESIZE' />
          <DrawerBody>Body</DrawerBody>
        </DrawerContent>
      </Drawer>,
    );
    await flush();
    const handle = screen.getByTestId('resize');
    expect(handle.tagName).toBe('BUTTON');
    expect(handle).toHaveAttribute('data-analytics-id', 'DRAWER_RESIZE');
    expect(handle).toHaveAttribute('aria-label', 'Resize');
    expect(handle).toHaveAttribute('data-slot', 'resize-handle');
  });
});

describe('Handler composition', () => {
  it('consumer onClick on DrawerTrigger fires alongside the open', async () => {
    const onClick = rs.fn();
    render(
      <Drawer>
        <DrawerTrigger data-testid='trigger' onClick={onClick}>
          Open
        </DrawerTrigger>
        <DrawerContent>
          <DrawerBody>Body</DrawerBody>
        </DrawerContent>
      </Drawer>,
    );
    await userEvent.click(screen.getByTestId('trigger'));
    await flush();
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Body')).toBeVisible();
    await pressEscape();
  });

  it('consumer onMouseDown on DrawerResizeHandle composes with the drag start', async () => {
    const onMouseDown = rs.fn();
    const onResizeStart = rs.fn();
    render(
      <Drawer open minWidth={100}>
        <DrawerContent>
          <DrawerResizeHandle
            data-testid='resize'
            onMouseDown={onMouseDown}
            onResizeStart={onResizeStart}
          />
          <DrawerBody>Body</DrawerBody>
        </DrawerContent>
      </Drawer>,
    );
    await flush();
    await dragHandle(screen.getByTestId('resize'), 500, []);
    expect(onMouseDown).toHaveBeenCalledTimes(1);
    expect(onResizeStart).toHaveBeenCalledTimes(1);
  });

  it('consumer onClick on a DrawerClose asChild Button fires alongside the close', async () => {
    const onClick = rs.fn();
    render(<Basic />);
    await open();
    const cancel = screen.getByTestId('cancel');
    cancel.addEventListener('click', onClick);
    await press(cancel);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(byId('drawer--content')).toBeNull();
  });
});

describe('Veto: onOpenChange details replace onEscapeKeyDown / onInteractOutside (#4)', () => {
  it('Escape reports reason escape with the KeyboardEvent', async () => {
    const onOpenChange = rs.fn();
    render(<Basic open onOpenChange={onOpenChange} />);
    await flush();
    await pressEscape();
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    const [next, details] = onOpenChange.mock.calls[0] ?? [];
    expect(next).toBe(false);
    expect(details.reason).toBe('escape-key');
    expect(details.event).toMatchObject({ key: 'Escape' });
  });

  it('a press outside reports reason outside-press with the pointer event', async () => {
    const onOpenChange = rs.fn();
    render(<Basic open onOpenChange={onOpenChange} />);
    await flush();
    await press(screen.getByTestId('drawer--overlay'));
    const [next, details] = onOpenChange.mock.calls[0] ?? [];
    expect(next).toBe(false);
    expect(details.reason).toBe('outside-press');
    expect(details.event?.target).toBe(screen.getByTestId('drawer--overlay'));
  });

  it('non-modal: focus moving out reports reason focus-out', async () => {
    const onOpenChange = rs.fn();
    render(
      <>
        <button type='button'>Elsewhere</button>
        <Basic open modal={false} onOpenChange={onOpenChange} />
      </>,
    );
    await flush();
    act(() => screen.getByRole('button', { name: 'Elsewhere' }).focus());
    await flush();
    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: 'focus-out' }),
    );
  });
});

describe('details.cancel() keeps it open, uncontrolled (Review Focus 4)', () => {
  const keepOpen = (open: boolean, details: DrawerOpenChangeDetails) => {
    if (!open) details.cancel();
  };

  for (const [reason, close] of [
    ['escape-key', () => pressEscape()],
    ['outside-press', () => press(screen.getByTestId('drawer--overlay'))],
    ['close-press', () => press(screen.getByTestId('cancel'))],
  ] as const) {
    it(reason, async () => {
      const onOpenChange = rs.fn(keepOpen);
      const { unmount } = render(<Basic onOpenChange={onOpenChange} />);
      await open();
      onOpenChange.mockClear();
      await close();
      expect(onOpenChange).toHaveBeenCalledWith(false, expect.objectContaining({ reason }));
      expect(onOpenChange.mock.calls[0]?.[1].canceled).toBe(true);
      expect(screen.getByTestId('drawer--content')).toHaveAttribute('data-state', 'open');
      unmount();
    });
  }

  it('focus-outside (non-modal)', async () => {
    const onOpenChange = rs.fn(keepOpen);
    render(
      <>
        <button type='button'>Elsewhere</button>
        <Basic modal={false} onOpenChange={onOpenChange} />
      </>,
    );
    await open();
    act(() => screen.getByRole('button', { name: 'Elsewhere' }).focus());
    await flush();
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'focus-out', canceled: true }),
    );
    expect(screen.getByTestId('drawer--content')).toHaveAttribute('data-state', 'open');
  });
});

describe('DrawerResizeHandle (DS mousedown contract)', () => {
  it('fires onResizeStart({ event }) on mousedown and onWidthCommit(width) on mouseup', async () => {
    const onResizeStart = rs.fn<(details: DrawerResizeStartDetails) => void>();
    const onWidthCommit = rs.fn<(width: number, details: DrawerWidthCommitDetails) => void>();
    render(
      <Drawer open minWidth={100} maxWidth={1000} onWidthCommit={onWidthCommit}>
        <DrawerContent>
          <DrawerResizeHandle data-testid='resize' onResizeStart={onResizeStart} />
          <DrawerBody>Body</DrawerBody>
        </DrawerContent>
      </Drawer>,
    );
    await flush();
    const handle = screen.getByTestId('resize');
    act(() => {
      fireEvent.mouseDown(handle, { clientX: 500 });
    });
    expect(onResizeStart).toHaveBeenCalledTimes(1);
    expect(onResizeStart.mock.calls[0]?.[0].event).toBeInstanceOf(MouseEvent);
    expect(onWidthCommit).not.toHaveBeenCalled();
    // delta = 500 - 200 = 300; jsdom's offsetWidth is 0, so clamp(300, 100, 1000) = 300 (DS :280).
    act(() => {
      fireEvent.mouseMove(document, { clientX: 200 });
      fireEvent.mouseUp(document);
    });
    await flush();
    expect(onWidthCommit).toHaveBeenCalledTimes(1);
    expect(onWidthCommit).toHaveBeenCalledWith(300, expect.objectContaining({ reason: 'drag' }));
    expect(onWidthCommit.mock.calls[0]?.[1]).not.toHaveProperty('cancel');
  });

  it('a consumer onMouseDown that prevents default keeps the width and starts nothing', async () => {
    const onResizeStart = rs.fn();
    const onWidthChange = rs.fn();
    const block = (event: { preventDefault(): void }) => event.preventDefault();
    render(
      <Drawer open onWidthChange={onWidthChange}>
        <DrawerContent>
          <DrawerResizeHandle
            data-testid='resize'
            onMouseDown={block}
            onResizeStart={onResizeStart}
          />
        </DrawerContent>
      </Drawer>,
    );
    await flush();
    await dragHandle(screen.getByTestId('resize'), 500, [100]);
    expect(onResizeStart).not.toHaveBeenCalled();
    expect(onWidthChange).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog').style.width).toBe('640px');
    expect(screen.getByTestId('resize')).not.toHaveAttribute('data-resizing');
  });

  it('the press does not move focus and its mousedown is defaultPrevented', async () => {
    render(<Basic open handle />);
    await flush();
    const before = document.activeElement;
    const handle = screen.getByTestId('drawer--resize-handle');
    let prevented = false;
    act(() => {
      prevented = !fireEvent.mouseDown(handle, { clientX: 500 });
    });
    expect(prevented).toBe(true);
    expect(document.activeElement).toBe(before);
    act(() => {
      fireEvent.mouseUp(document);
    });
    await flush();
  });

  it('a touch or pen pointerdown does not resize (mouse only, DS parity)', async () => {
    const onResizeStart = rs.fn();
    render(
      <Drawer open>
        <DrawerContent>
          <DrawerResizeHandle data-testid='resize' onResizeStart={onResizeStart} />
        </DrawerContent>
      </Drawer>,
    );
    await flush();
    const handle = screen.getByTestId('resize');
    for (const type of ['touch', 'pen']) {
      act(() => {
        pointer('pointerdown', handle, type);
        pointer('pointermove', document.body, type);
        pointer('pointerup', document.body, type);
      });
    }
    await flush();
    expect(onResizeStart).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog').style.width).toBe('640px');
  });

  it('while dragging: data-resizing on handle and content, transition-none, and the positioner transition-transform (DS)', async () => {
    render(<Basic open handle />);
    await flush();
    const handle = screen.getByTestId('drawer--resize-handle');
    const content = screen.getByTestId('drawer--content');
    const positioner = screen.getByTestId('drawer--positioner');
    expect(positioner).not.toHaveClass('transition-transform');
    expect(content).not.toHaveClass('transition-none');
    act(() => {
      fireEvent.mouseDown(handle, { clientX: 500 });
    });
    expect(handle).toHaveAttribute('data-resizing', 'true');
    expect(content).toHaveAttribute('data-resizing', 'true');
    expect(content).toHaveClass('transition-none');
    expect(positioner).toHaveClass('transition-transform');
    act(() => {
      fireEvent.mouseUp(document);
    });
    await flush();
    expect(handle).not.toHaveAttribute('data-resizing');
    expect(content).not.toHaveAttribute('data-resizing');
    expect(positioner).not.toHaveClass('transition-transform');
  });

  it('the tooltip "Drag to resize" opens on hover, not while dragging', async () => {
    render(<Basic open handle />);
    await flush();
    const handle = screen.getByTestId('drawer--resize-handle');
    act(() => {
      fireEvent.mouseEnter(handle);
    });
    await flush();
    expect(screen.getByRole('tooltip')).toHaveTextContent('Drag to resize');
    act(() => {
      fireEvent.mouseDown(handle, { clientX: 500 });
    });
    await flush();
    expect(screen.queryByRole('tooltip')).toBeNull();
    act(() => {
      fireEvent.mouseUp(document);
    });
    await flush();
  });
});

describe('Width triad (Review Focus 7)', () => {
  it('defaults to 640 px; defaultWidth is read once', async () => {
    const { rerender } = render(<Basic open defaultWidth={800} />);
    await flush();
    expect(screen.getByRole('dialog').style.width).toBe('800px');
    rerender(<Basic open defaultWidth={400} />);
    expect(screen.getByRole('dialog').style.width).toBe('800px');
    cleanup();
    render(<Basic open />);
    await flush();
    expect(screen.getByRole('dialog').style.width).toBe('640px');
  });

  it('a controlled width follows the prop, and a drag asks through onWidthChange', async () => {
    const onWidthChange = rs.fn();
    const { rerender } = render(<Basic open handle width={700} onWidthChange={onWidthChange} />);
    await flush();
    const content = screen.getByRole('dialog');
    expect(content.style.width).toBe('700px');
    rerender(<Basic open handle width='50%' onWidthChange={onWidthChange} />);
    expect(content.style.width).toBe('50%');
    measure(content, 640);
    await dragHandle(screen.getByTestId('drawer--resize-handle'), 500, [400]);
    expect(onWidthChange).toHaveBeenCalledWith(740, expect.objectContaining({ reason: 'drag' }));
    // The owner did not take it: the prop stands.
    expect(content.style.width).toBe('50%');
  });

  it('a string width becomes px on the first move', async () => {
    render(<Basic open handle defaultWidth='50%' />);
    await flush();
    const content = screen.getByRole('dialog');
    expect(content.style.width).toBe('50%');
    measure(content, 640);
    await dragHandle(screen.getByTestId('drawer--resize-handle'), 500, [490]);
    expect(content.style.width).toBe('650px');
  });

  it('a 400 px drag widens within [min, max]', async () => {
    const onWidthCommit = rs.fn();
    render(<Basic open handle defaultWidth={480} onWidthCommit={onWidthCommit} />);
    await flush();
    const content = screen.getByRole('dialog');
    measure(content, 480);
    await dragHandle(screen.getByTestId('drawer--resize-handle'), 1000, [800, 600]);
    expect(content.style.width).toBe('880px');
    expect(onWidthCommit).toHaveBeenLastCalledWith(880, expect.anything());
    // Clamped at max 1130 and min 400.
    measure(content, 880);
    await dragHandle(screen.getByTestId('drawer--resize-handle'), 1000, [0]);
    expect(content.style.width).toBe('1130px');
    measure(content, 1130);
    await dragHandle(screen.getByTestId('drawer--resize-handle'), 0, [1500]);
    expect(content.style.width).toBe('400px');
    expect(onWidthCommit).toHaveBeenLastCalledWith(400, expect.anything());
  });

  it('details.cancel() keeps the width (uncontrolled); onWidthCommit reports the last accepted width', async () => {
    const seen: DrawerWidthChangeDetails[] = [];
    // Accepts up to 700 px, cancels anything wider.
    const onWidthChange = (width: number, details: DrawerWidthChangeDetails) => {
      if (width > 700) details.cancel();
      seen.push(details);
    };
    const onWidthCommit = rs.fn();
    render(<Basic open handle onWidthChange={onWidthChange} onWidthCommit={onWidthCommit} />);
    await flush();
    const content = screen.getByRole('dialog');
    measure(content, 640);
    await dragHandle(screen.getByTestId('drawer--resize-handle'), 500, [450, 300]);
    expect(seen.map(details => details.canceled)).toEqual([false, true]);
    expect(content.style.width).toBe('690px');
    expect(onWidthCommit).toHaveBeenCalledWith(690, expect.objectContaining({ reason: 'drag' }));
  });

  it('the kernel drawer: setSize runs createChange (cancel, controlled, defaultSize once)', () => {
    const changes: [number, boolean][] = [];
    const instance = drawer.create(
      {
        defaultSize: 640,
        maxSize: 1130,
        onSizeChange: (size, details) => {
          if (size === 900) details.cancel();
          changes.push([size, details.canceled]);
        },
      },
      'w',
    );
    const size = () => instance.store.get().size;
    expect(size()).toBe(640);
    expect(instance.api.setSize(700, 'drag')).toBe(true);
    expect(size()).toBe(700);
    expect(instance.api.setSize(900, 'drag')).toBe(false);
    expect(size()).toBe(700);
    expect(changes).toEqual([
      [700, false],
      [900, true],
    ]);
    instance.setOptions({ defaultSize: 400, maxSize: 1130 });
    expect(size()).toBe(700);
    instance.setOptions({ size: 500, maxSize: 1130 });
    expect(instance.api.setSize(800, 'drag')).toBe(true);
    expect(size()).toBe(500);
  });
});

describe('DrawerHeader grouping of DrawerTitle / DrawerDescription', () => {
  it('stacks DrawerTitle and DrawerDescription in a column, with DrawerDescription cascading data-testid', async () => {
    render(
      <Drawer data-testid='drawer' open>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Title</DrawerTitle>
            <DrawerDescription>Supporting text</DrawerDescription>
          </DrawerHeader>
          <DrawerBody>Body</DrawerBody>
        </DrawerContent>
      </Drawer>,
    );
    await flush();
    const description = screen.getByTestId('drawer--description');
    expect(description).toHaveAttribute('data-slot', 'drawer-description');
    expect(description).toHaveTextContent('Supporting text');
    const title = screen.getByText('Title');
    expect(title.parentElement).toBe(description.parentElement);
    expect(title.parentElement?.className).toContain('flex-col');
  });

  it('keeps a trailing non-title/description child as a row sibling', async () => {
    render(
      <Drawer data-testid='drawer' open>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Title</DrawerTitle>
            <DrawerDescription>Supporting text</DrawerDescription>
            <button type='button' data-testid='extra'>
              Extra action
            </button>
          </DrawerHeader>
          <DrawerBody>Body</DrawerBody>
        </DrawerContent>
      </Drawer>,
    );
    await flush();
    const description = screen.getByTestId('drawer--description');
    expect(screen.getByTestId('extra').parentElement).not.toBe(description.parentElement);
  });

  it('wires aria-describedby from the dialog content to DrawerDescription', async () => {
    render(
      <Drawer open>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Title</DrawerTitle>
            <DrawerDescription>Supporting text</DrawerDescription>
          </DrawerHeader>
          <DrawerBody>Body</DrawerBody>
        </DrawerContent>
      </Drawer>,
    );
    await flush();
    const describedBy = screen.getByRole('dialog').getAttribute('aria-describedby');
    expect(describedBy).toBeTruthy();
    const descriptionEl = describedBy ? document.getElementById(describedBy) : null;
    expect(descriptionEl).toHaveTextContent('Supporting text');
  });

  it('has no aria-describedby without a DrawerDescription (O7; DS reserves a dangling id)', async () => {
    render(
      <Drawer open>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Title</DrawerTitle>
          </DrawerHeader>
          <DrawerBody>Body</DrawerBody>
        </DrawerContent>
      </Drawer>,
    );
    await flush();
    expect(screen.getByRole('dialog')).not.toHaveAttribute('aria-describedby');
  });
});

describe('Overlay handoff', () => {
  it('keeps a freshly mounted Drawer open when a closing Dialog hands off to it (:389)', async () => {
    const user = userEvent.setup();
    const onDrawerOpenChange = rs.fn();

    const Flow = () => {
      const [dialogOpen, setDialogOpen] = useState(true);
      const [drawerOpen, setDrawerOpen] = useState(false);
      const handleContinue = () => {
        setDialogOpen(false);
        setDrawerOpen(true);
      };
      const handleDrawer = (next: boolean, details: DrawerOpenChangeDetails) => {
        onDrawerOpenChange(next, details);
        setDrawerOpen(next);
      };
      return (
        <>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogContent>
              <DialogBody>
                <Button onClick={handleContinue}>Continue</Button>
              </DialogBody>
            </DialogContent>
          </Dialog>
          {drawerOpen && (
            <Drawer open onOpenChange={handleDrawer}>
              <DrawerContent>
                <DrawerBody>Drawer body</DrawerBody>
              </DrawerContent>
            </Drawer>
          )}
        </>
      );
    };

    render(<Flow />);
    await flush();
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    await flush();
    expect(onDrawerOpenChange).not.toHaveBeenCalled();
    expect(screen.getByText('Drawer body')).toBeInTheDocument();
  });

  it('keeps a Drawer rendered beside the closing DialogContent open (:444)', async () => {
    const user = userEvent.setup();
    const onDrawerOpenChange = rs.fn();

    const Flow = () => {
      const [step, setStep] = useState<'create' | 'continue'>('create');
      const handleContinue = () => setStep('continue');
      return (
        <Dialog open={step === 'create'}>
          <DialogContent>
            <DialogBody>
              <Button onClick={handleContinue}>Continue</Button>
            </DialogBody>
          </DialogContent>
          {step === 'continue' && (
            <Drawer open onOpenChange={onDrawerOpenChange}>
              <DrawerContent>
                <DrawerBody>Drawer body</DrawerBody>
              </DrawerContent>
            </Drawer>
          )}
        </Dialog>
      );
    };

    render(<Flow />);
    await flush();
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    await flush();
    expect(onDrawerOpenChange).not.toHaveBeenCalled();
    expect(screen.getByText('Drawer body')).toBeInTheDocument();
  });

  // Replaces `keepOpenUnlessAncestorCloses` (:478): the kernel closes logical children only.
  it('only a logical child closes with its parent: a Drawer in the content does, one beside it does not', async () => {
    const child = rs.fn();
    const beside = rs.fn();
    const tree = (isOpen: boolean) => (
      <Drawer data-testid='parent' open={isOpen}>
        <DrawerContent>
          <Drawer data-testid='child' defaultOpen onOpenChange={child}>
            <DrawerContent>Child</DrawerContent>
          </Drawer>
        </DrawerContent>
        <Drawer data-testid='beside' defaultOpen onOpenChange={beside}>
          <DrawerContent>Beside</DrawerContent>
        </Drawer>
      </Drawer>
    );
    const { rerender } = render(tree(true));
    await flush();
    rerender(tree(false));
    await flush();
    expect(child).toHaveBeenCalledTimes(1);
    expect(child).toHaveBeenCalledWith(false, expect.objectContaining({ reason: 'parent-close' }));
    expect(byId('child--content')).toBeNull();
    expect(beside).not.toHaveBeenCalled();
    expect(screen.getByTestId('beside--content')).toBeInTheDocument();
    await pressEscape();
  });

  it('keeps a modal Drawer open when focus is moved outside programmatically (:507)', async () => {
    const onOpenChange = rs.fn();
    render(
      <>
        <button type='button'>Add</button>
        <Drawer open onOpenChange={onOpenChange}>
          <DrawerContent>
            <DrawerBody>Body</DrawerBody>
          </DrawerContent>
        </Drawer>
      </>,
    );
    await flush();
    act(() => screen.getByRole('button', { name: 'Add', hidden: true }).focus());
    await flush();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('still closes a non-modal Drawer when focus moves outside (:530)', async () => {
    const onOpenChange = rs.fn();
    render(
      <>
        <button type='button'>Elsewhere</button>
        <Drawer open modal={false} onOpenChange={onOpenChange}>
          <DrawerContent>
            <DrawerBody>Body</DrawerBody>
          </DrawerContent>
        </Drawer>
      </>,
    );
    await flush();
    act(() => screen.getByRole('button', { name: 'Elsewhere' }).focus());
    await flush();
    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
  });

  it('keeps a non-modal Drawer open when focus lands inside an exiting dialog layer (:553)', async () => {
    const onOpenChange = rs.fn();
    render(
      <>
        <div data-testid='leaving'>
          <button type='button'>Leave without saving</button>
        </div>
        <Drawer open modal={false} onOpenChange={onOpenChange}>
          <DrawerContent>
            <DrawerBody>Body</DrawerBody>
          </DrawerContent>
        </Drawer>
      </>,
    );
    const release = holdExiting(screen.getByTestId('leaving'));
    await flush();
    act(() => screen.getByRole('button', { name: 'Leave without saving' }).focus());
    await flush();
    expect(onOpenChange).not.toHaveBeenCalled();
    release();
  });
});

// DS `useNonModalFocusReturn` (:579-748), now the kernel's non-modal bind.
describe('Non-modal focus return', () => {
  const NonModalDrawer = ({
    modal = false,
    closeOnInteractOutside,
  }: {
    modal?: boolean;
    closeOnInteractOutside?: boolean;
  }) => {
    const [isOpen, setOpen] = useState(false);
    const handleOpen = () => setOpen(true);
    return (
      <>
        <Button onClick={handleOpen}>Open</Button>
        <Button onClick={handleOpen}>Open another</Button>
        <button type='button'>Elsewhere</button>
        <p>Page text</p>
        <Drawer
          open={isOpen}
          onOpenChange={setOpen}
          modal={modal}
          overlay={false}
          closeOnInteractOutside={closeOnInteractOutside}
        >
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>Title</DrawerTitle>
              <DrawerClose />
            </DrawerHeader>
            <DrawerBody>Body</DrawerBody>
          </DrawerContent>
        </Drawer>
      </>
    );
  };

  const openFromButton = async (user: ReturnType<typeof userEvent.setup>, name = 'Open') => {
    await user.click(screen.getByRole('button', { name }));
    await flush();
    act(() => screen.getByRole('button', { name: /close/i }).focus());
  };

  it(':621 returns focus to the element that opened the drawer, without scrolling', async () => {
    const user = userEvent.setup();
    render(<NonModalDrawer />);
    const opener = screen.getByRole('button', { name: 'Open' });
    const focus = rs.spyOn(opener, 'focus');
    await openFromButton(user);
    await user.keyboard('{Escape}');
    await flush();
    expect(screen.queryByText('Body')).toBeNull();
    expect(document.activeElement).toBe(opener);
    expect(focus).toHaveBeenCalledWith(expect.objectContaining({ preventScroll: true }));
  });

  it(':637 leaves focus where the user moved it when the drawer closes', async () => {
    const user = userEvent.setup();
    render(<NonModalDrawer />);
    await openFromButton(user);
    const elsewhere = screen.getByRole('button', { name: 'Elsewhere' });
    act(() => elsewhere.focus());
    await flush();
    expect(screen.queryByText('Body')).toBeNull();
    expect(document.activeElement).toBe(elsewhere);
  });

  it(':650 does not return focus when a click on the page closes the drawer', async () => {
    const user = userEvent.setup();
    render(<NonModalDrawer />);
    await openFromButton(user);
    await user.click(screen.getByText('Page text'));
    await flush();
    expect(screen.queryByText('Body')).toBeNull();
    expect(document.activeElement).not.toBe(screen.getByRole('button', { name: 'Open' }));
  });

  it(':662 returns focus to the page element that last retargeted the open drawer', async () => {
    const user = userEvent.setup();
    render(<NonModalDrawer closeOnInteractOutside={false} />);
    await openFromButton(user);
    await user.click(screen.getByRole('button', { name: 'Open another' }));
    await flush();
    act(() => screen.getByRole('button', { name: /close/i }).focus());
    await user.keyboard('{Escape}');
    await flush();
    expect(screen.queryByText('Body')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Open another' }));
  });

  it(':677 returns focus to the DrawerTrigger when a pointer press did not focus it', async () => {
    const user = userEvent.setup();
    render(
      <Drawer modal={false} overlay={false}>
        <DrawerTrigger data-testid='trigger'>Open</DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Title</DrawerTitle>
            <DrawerClose />
          </DrawerHeader>
          <DrawerBody>Body</DrawerBody>
        </DrawerContent>
      </Drawer>,
    );
    fireEvent.click(screen.getByTestId('trigger'));
    await flush();
    act(() => screen.getByRole('button', { name: /close/i }).focus());
    await user.keyboard('{Escape}');
    await flush();
    expect(screen.queryByText('Body')).toBeNull();
    expect(document.activeElement).toBe(screen.getByTestId('trigger'));
  });

  it(':704 leaves focus in another open drawer when this one closes', async () => {
    const DrawerBesideDrawer = ({ isOpen }: { isOpen: boolean }) => (
      <>
        <Button>Open</Button>
        <Drawer open modal={false} overlay={false}>
          <DrawerContent>
            <DrawerBody>
              <input aria-label='Name' />
            </DrawerBody>
          </DrawerContent>
        </Drawer>
        <Drawer open={isOpen} modal={false} overlay={false}>
          <DrawerContent>
            <DrawerBody>Body</DrawerBody>
          </DrawerContent>
        </Drawer>
      </>
    );
    const { rerender } = render(<DrawerBesideDrawer isOpen={false} />);
    await flush();
    act(() => screen.getByRole('button', { name: 'Open' }).focus());
    rerender(<DrawerBesideDrawer isOpen />);
    await flush();
    const input = screen.getByRole('textbox', { name: 'Name' });
    act(() => input.focus());
    rerender(<DrawerBesideDrawer isOpen={false} />);
    await flush();
    expect(document.activeElement).toBe(input);
  });

  it(':737 keeps an open drawer open, with focus inside, when modal changes', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<NonModalDrawer />);
    await openFromButton(user);
    rerender(<NonModalDrawer modal />);
    await flush();
    expect(screen.getByText('Body')).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /close/i }));
  });
});

describe('Stacking without a layer', () => {
  it('keeps the positioner and overlay z-index valid when --layer-index is unset (:750)', async () => {
    expect(drawerPositionerVariants()).toContain('var(--layer-index,0)');
    render(<Overlay data-testid='overlay' />);
    expect(screen.getByTestId('overlay').className).toContain('var(--layer-index,0)');
    cleanup();
    render(<Basic open />);
    await flush();
    expect(screen.getByTestId('drawer--positioner').className).toContain('var(--layer-index,0)');
    expect(screen.getByTestId('drawer--positioner').style.getPropertyValue('--layer-index')).toBe(
      '0',
    );
  });
});

describe('Nesting and push-back', () => {
  it('Drawer > Drawer > Drawer: the counts are 1 and 2, and close back down', async () => {
    render(
      <Drawer data-testid='l1'>
        <DrawerTrigger>One</DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Level 1</DrawerTitle>
            <Drawer data-testid='l2'>
              <DrawerTrigger>Two</DrawerTrigger>
              <DrawerContent>
                <DrawerHeader>
                  <DrawerTitle>Level 2</DrawerTitle>
                  <Drawer data-testid='l3'>
                    <DrawerTrigger>Three</DrawerTrigger>
                    <DrawerContent>
                      <DrawerClose asChild>
                        <Button>Back</Button>
                      </DrawerClose>
                    </DrawerContent>
                  </Drawer>
                </DrawerHeader>
              </DrawerContent>
            </Drawer>
          </DrawerHeader>
        </DrawerContent>
      </Drawer>,
    );
    await open('l1');
    const l1 = screen.getByTestId('l1--content');
    expect(l1).not.toHaveAttribute('data-has-nested-same');
    await open('l2');
    expect(l1).toHaveAttribute('data-has-nested-same', '');
    expect(l1.style.getPropertyValue('--nested-same-kind-count')).toBe('1');
    expect(screen.getByTestId('l2--positioner').style.getPropertyValue('--layer-index')).toBe('1');
    await open('l3');
    expect(l1.style.getPropertyValue('--nested-same-kind-count')).toBe('2');
    expect(
      screen.getByTestId('l2--content').style.getPropertyValue('--nested-same-kind-count'),
    ).toBe('1');
    await press(screen.getByRole('button', { name: 'Back' }));
    expect(byId('l3--content')).toBeNull();
    expect(l1.style.getPropertyValue('--nested-same-kind-count')).toBe('1');
    await pressEscape();
    expect(byId('l2--content')).toBeNull();
    expect(l1).not.toHaveAttribute('data-has-nested-same');
    await pressEscape();
  });

  it('Drawer > Dialog: no push-back (Drawer.e2e.ts:109)', async () => {
    render(
      <Drawer data-testid='drawer'>
        <DrawerTrigger>Open drawer</DrawerTrigger>
        <DrawerContent>
          <DrawerBody>
            <Dialog data-testid='dialog'>
              <DialogTrigger>Open dialog</DialogTrigger>
              <DialogContent>Dialog</DialogContent>
            </Dialog>
          </DrawerBody>
        </DrawerContent>
      </Drawer>,
    );
    await open('drawer');
    await open('dialog');
    expect(screen.getByTestId('dialog--content')).toBeInTheDocument();
    expect(screen.getByTestId('drawer--content')).not.toHaveAttribute('data-has-nested-same');
    await pressEscape();
    await pressEscape();
  });
  // Dialog > Drawer: lab/components/Dialog/Dialog.test.tsx.
});

describe('Interactions (Drawer.e2e.ts)', () => {
  it('opens on the trigger; the overlay press closes it at once (no retry)', async () => {
    render(<Basic />);
    expect(byId('drawer--content')).toBeNull();
    await open();
    expect(screen.getByTestId('drawer--content')).toHaveAttribute('data-state', 'open');
    await press(screen.getByTestId('drawer--overlay'));
    expect(byId('drawer--content')).toBeNull();
  });

  it('the header close closes it', async () => {
    render(<Basic />);
    await open();
    await press(screen.getByTestId('drawer--close'));
    expect(byId('drawer--content')).toBeNull();
  });

  it('Escape closes it; closeOnEscape={false} keeps it open', async () => {
    const { unmount } = render(<Basic />);
    await open();
    await pressEscape();
    expect(byId('drawer--content')).toBeNull();
    unmount();
    render(<Basic closeOnEscape={false} />);
    await open();
    await pressEscape();
    expect(screen.getByTestId('drawer--content')).toBeInTheDocument();
    await press(screen.getByTestId('cancel'));
  });

  it('a lab Select and DropdownMenu above a nested drawer are interactive (:130, :163)', async () => {
    const collection = createListCollection({
      items: [
        { label: 'React', value: 'react' },
        { label: 'Vue', value: 'vue' },
      ],
    });
    const onSelect = rs.fn();
    render(
      <Drawer data-testid='l1'>
        <DrawerTrigger>One</DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Level 1</DrawerTitle>
            <Drawer data-testid='l2'>
              <DrawerTrigger>Two</DrawerTrigger>
              <DrawerContent>
                <DrawerBody>
                  <Select collection={collection} data-testid='nested-select'>
                    <SelectButton data-testid='select-trigger' />
                    <SelectPositioner>
                      <SelectContent>
                        {collection.items.map(item => (
                          <SelectOption key={item.value} item={item} data-testid={item.value}>
                            <SelectOptionText>{item.label}</SelectOptionText>
                          </SelectOption>
                        ))}
                      </SelectContent>
                    </SelectPositioner>
                  </Select>
                  <DropdownMenu data-testid='nested-dropdown'>
                    <DropdownMenuTrigger asChild>
                      <Button data-testid='menu-trigger'>Open menu</Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuItem data-testid='first' onSelect={onSelect}>
                        First action
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </DrawerBody>
              </DrawerContent>
            </Drawer>
          </DrawerHeader>
        </DrawerContent>
      </Drawer>,
    );
    await open('l1');
    await open('l2');
    await userEvent.click(screen.getByTestId('select-trigger'));
    await flush();
    expect(screen.getByTestId('nested-select--content').closest('[inert]')).toBeNull();
    await userEvent.click(screen.getByTestId('vue'));
    await flush();
    expect(byId('nested-select--content')).toBeNull();
    expect(screen.getByTestId('select-trigger')).toHaveTextContent('Vue');
    expect(screen.getByTestId('l2--content')).toBeInTheDocument();
    await userEvent.click(screen.getByTestId('menu-trigger'));
    await flush();
    expect(screen.getByTestId('first').closest('[inert]')).toBeNull();
    await userEvent.click(screen.getByTestId('first'));
    await flush();
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(byId('nested-dropdown--content')).toBeNull();
    expect(screen.getByTestId('l1--content')).toBeInTheDocument();
    expect(screen.getByTestId('l2--content')).toBeInTheDocument();
    await pressEscape();
    await pressEscape();
  });

  it(':235 a drag lands on the content width every frame, which a child ResizeObserver sees (ResizableWithOverflowList)', async () => {
    render(<Basic open handle defaultWidth={480} />);
    await flush();
    const content = screen.getByRole('dialog');
    const handle = screen.getByTestId('drawer--resize-handle');
    measure(content, 480);
    const widths: string[] = [];
    act(() => {
      fireEvent.mouseDown(handle, { clientX: 1000 });
    });
    expect(handle).toHaveAttribute('data-resizing', 'true');
    for (let x = 980; x >= 600; x -= 20) {
      act(() => {
        fireEvent.mouseMove(document, { clientX: x });
      });
      await frame();
      widths.push(content.style.width);
    }
    act(() => {
      fireEvent.mouseUp(document);
    });
    await flush();
    expect(widths.at(0)).toBe('500px');
    expect(widths.at(-1)).toBe('880px');
    expect(new Set(widths).size).toBe(widths.length);
  });

  it(':277 the body content keeps min-w-0! and its classes, so a long value truncates (LongValues)', async () => {
    render(<Basic open />);
    await flush();
    const content = screen.getByTestId('drawer--body--content');
    expect(content).toHaveAttribute('data-slot', 'drawer-scroll-area-content');
    // `min-w-0!` beats the content's `min-w-fit` (O3), as DS's beats Zag's inline fit-content.
    expect(content).toHaveClass('flex', 'flex-col', 'px-24', 'min-h-full', 'h-auto', 'min-w-0!');
  });

  it('non-modal: Escape returns focus to the trigger; a page press dismisses without refocus', async () => {
    render(
      <>
        <p>Page text</p>
        <Basic modal={false} overlay={false} />
      </>,
    );
    act(() => screen.getByTestId('drawer--trigger').focus());
    await userEvent.keyboard('{Enter}');
    await flush();
    expect(screen.getByTestId('drawer--content')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await flush();
    expect(byId('drawer--content')).toBeNull();
    expect(document.activeElement).toBe(screen.getByTestId('drawer--trigger'));

    await userEvent.keyboard('{Enter}');
    await flush();
    await userEvent.click(screen.getByText('Page text'));
    await flush();
    expect(byId('drawer--content')).toBeNull();
    expect(document.activeElement).not.toBe(screen.getByTestId('drawer--trigger'));
  });
});

describe('Pattern', () => {
  it("checkPattern(content, 'dialog') gives 0 problems, the resize handle included", async () => {
    const { container } = render(
      <div>
        <button type='button'>before</button>
        <Basic handle />
        <button type='button'>after</button>
      </div>,
    );
    act(() => screen.getByTestId('drawer--trigger').focus());
    await userEvent.keyboard('{Enter}');
    await flush();
    await checkPattern(defined(container.firstElementChild, 'the root'), 'dialog', { act });
    await pressEscape();
  });
});

type SizeProps = { width?: number | string; defaultWidth?: number | string };
// What the fixtures render, which the lab and the DS kits both fit.
interface Kit {
  Drawer: FC<SizeProps & { 'data-testid'?: string; overlay?: boolean; children: ReactNode }>;
  DrawerTrigger: FC<{ asChild?: boolean; children: ReactNode }>;
  DrawerContent: FC<{ children: ReactNode }>;
  DrawerHeader: FC<{ children: ReactNode }>;
  DrawerTitle: FC<{ children: ReactNode }>;
  DrawerDescription: FC<{ children: ReactNode }>;
  DrawerBody: FC<{ children: ReactNode }>;
  DrawerFooter: FC<{ children: ReactNode }>;
  DrawerFooterControls: FC<{ placement?: 'left' | 'right'; children: ReactNode }>;
  DrawerClose: FC<{ asChild?: boolean; children: ReactNode }>;
  DrawerResizeHandle: FC<object>;
}
const LAB: Kit = LabIndex;
const DS: Kit = DsIndex;
type Size = (width: number | string) => SizeProps;
const labSize: Size = width => ({ defaultWidth: width });
const dsSize: Size = width => ({ width });

const fill = 'w-full rounded-12 bg-bg-surface-5 flex-1 min-h-0';
const tall = 'w-full rounded-12 bg-bg-surface-5 h-[100px]';
const ROWS = Array.from({ length: 20 }, (_, i) => `row-${i}`);

const Trigger = ({ K, label }: { K: Kit; label: string }) => (
  <K.DrawerTrigger asChild>
    <Button variant='outline' color='neutral'>
      {label}
    </Button>
  </K.DrawerTrigger>
);

// The DS story bodies (components/Drawer/Drawer.stories.tsx), the placeholder as a plain div.
const fixtures: Record<string, (K: Kit, size: Size) => ReactElement> = {
  Basic: K => (
    <K.Drawer data-testid='drw'>
      <Trigger K={K} label='Open Drawer' />
      <K.DrawerContent>
        <K.DrawerHeader>
          <K.DrawerTitle>Drawer Title</K.DrawerTitle>
        </K.DrawerHeader>
        <K.DrawerBody>
          <div className={fill} />
        </K.DrawerBody>
      </K.DrawerContent>
    </K.Drawer>
  ),
  WithFooter: K => (
    <K.Drawer data-testid='drw'>
      <Trigger K={K} label='Open Drawer' />
      <K.DrawerContent>
        <K.DrawerHeader>
          <K.DrawerTitle>Drawer's title</K.DrawerTitle>
        </K.DrawerHeader>
        <K.DrawerBody>
          <div className={fill} />
        </K.DrawerBody>
        <K.DrawerFooter>
          <K.DrawerFooterControls>
            <Button variant='ghost' color='neutral' size='large'>
              Button
            </Button>
            <Button variant='primary' color='brand' size='large'>
              Button
            </Button>
          </K.DrawerFooterControls>
        </K.DrawerFooter>
      </K.DrawerContent>
    </K.Drawer>
  ),
  WithDescription: K => (
    <K.Drawer data-testid='drw'>
      <Trigger K={K} label='Open Drawer' />
      <K.DrawerContent>
        <K.DrawerHeader>
          <K.DrawerTitle>Drawer's title</K.DrawerTitle>
          <K.DrawerDescription>Description TBD</K.DrawerDescription>
        </K.DrawerHeader>
        <K.DrawerBody>
          <div className={fill} />
        </K.DrawerBody>
      </K.DrawerContent>
    </K.Drawer>
  ),
  WithAgent: (K, size) => (
    <K.Drawer data-testid='drw' {...size(960)}>
      <Trigger K={K} label='Open Agent Drawer' />
      <K.DrawerContent>
        <K.DrawerHeader>
          <K.DrawerTitle>Attack spike</K.DrawerTitle>
          <K.DrawerDescription>
            <HStack gap={8} align='center' wrap='wrap' className='mt-4'>
              <Badge color='amber' type='outline'>
                Needs approval
              </Badge>
              <Text size='sm' color='secondary'>
                Found by{' '}
                <AgentItem agent='radar'>
                  <AvatarContent>
                    <AvatarName className='font-medium'>Radar</AvatarName>
                  </AvatarContent>
                </AgentItem>
              </Text>
            </HStack>
          </K.DrawerDescription>
        </K.DrawerHeader>
        <K.DrawerBody>
          <div className={fill} />
        </K.DrawerBody>
      </K.DrawerContent>
    </K.Drawer>
  ),
  WithFooterLeftActions: K => (
    <K.Drawer data-testid='drw'>
      <Trigger K={K} label='Open with Footer Actions' />
      <K.DrawerContent>
        <K.DrawerHeader>
          <K.DrawerTitle>Footer with Left Actions</K.DrawerTitle>
        </K.DrawerHeader>
        <K.DrawerBody>
          <div className={fill} />
        </K.DrawerBody>
        <K.DrawerFooter>
          <K.DrawerFooterControls placement='left'>
            <DsSwitch>
              <SwitchControl />
              <SwitchLabel>Remember choice</SwitchLabel>
            </DsSwitch>
          </K.DrawerFooterControls>
          <K.DrawerClose asChild>
            <Button variant='ghost' color='neutral' size='large'>
              Cancel
            </Button>
          </K.DrawerClose>
        </K.DrawerFooter>
      </K.DrawerContent>
    </K.Drawer>
  ),
  Resizable: (K, size) => (
    <K.Drawer data-testid='drw' {...size(800)}>
      <Trigger K={K} label='Open Resizable Drawer (as number)' />
      <K.DrawerContent>
        <K.DrawerResizeHandle />
        <K.DrawerHeader>
          <K.DrawerTitle>Resizable Drawer</K.DrawerTitle>
        </K.DrawerHeader>
        <K.DrawerBody>
          <div className='py-12'>
            <p className='mb-16'>Drag the left edge to resize this drawer.</p>
          </div>
        </K.DrawerBody>
      </K.DrawerContent>
    </K.Drawer>
  ),
  Scrollable: K => (
    <K.Drawer data-testid='drw'>
      <Trigger K={K} label='Open Drawer with Scroll' />
      <K.DrawerContent>
        <K.DrawerHeader>
          <K.DrawerTitle>Scrollable Content</K.DrawerTitle>
        </K.DrawerHeader>
        <K.DrawerBody>
          <div className='flex flex-col gap-16 py-12'>
            {ROWS.map(row => (
              <div key={row} className={tall} />
            ))}
          </div>
        </K.DrawerBody>
        <K.DrawerFooter>
          <K.DrawerClose asChild>
            <Button variant='ghost' color='neutral' size='large'>
              Close
            </Button>
          </K.DrawerClose>
        </K.DrawerFooter>
      </K.DrawerContent>
    </K.Drawer>
  ),
  NoOverlay: K => (
    <K.Drawer data-testid='drw' overlay={false}>
      <Trigger K={K} label='Open without Overlay' />
      <K.DrawerContent>
        <K.DrawerHeader>
          <K.DrawerTitle>No Overlay</K.DrawerTitle>
        </K.DrawerHeader>
        <K.DrawerBody>
          <div className='py-12'>
            <p>This drawer has no overlay backdrop.</p>
          </div>
        </K.DrawerBody>
      </K.DrawerContent>
    </K.Drawer>
  ),
};

// WithTabs: DS `Tabs asChild` renders no element; the lab Tabs root is a `display: contents` div
// (ignored below), so the header, list and body stay the content's flex items in both.
const labWithTabs = (
  <Drawer data-testid='drw' defaultWidth={960}>
    <Trigger K={LAB} label='Open Drawer with Tabs' />
    <DrawerContent>
      <Tabs defaultValue='tab1' className='contents'>
        <DrawerHeader>
          <DrawerTitle>Tabbed Content</DrawerTitle>
        </DrawerHeader>
        <TabsList>
          <TabsTrigger value='tab1'>General</TabsTrigger>
          <TabsTrigger value='tab2'>Settings</TabsTrigger>
        </TabsList>
        <DrawerBody>
          <TabsContent value='tab1'>
            <div className={tall} />
          </TabsContent>
        </DrawerBody>
      </Tabs>
    </DrawerContent>
  </Drawer>
);
const dsWithTabs = (
  <DsIndex.Drawer data-testid='drw' width={960}>
    <Trigger K={DS} label='Open Drawer with Tabs' />
    <DsIndex.DrawerContent>
      <DsTabs defaultValue='tab1' asChild>
        <DsIndex.DrawerHeader>
          <DsIndex.DrawerTitle>Tabbed Content</DsIndex.DrawerTitle>
        </DsIndex.DrawerHeader>
        <DsTabsList>
          <DsTabsTrigger value='tab1'>General</DsTabsTrigger>
          <DsTabsTrigger value='tab2'>Settings</DsTabsTrigger>
        </DsTabsList>
        <DsIndex.DrawerBody>
          <DsTabsContent value='tab1'>
            <div className={tall} />
          </DsTabsContent>
        </DsIndex.DrawerBody>
      </DsTabs>
    </DsIndex.DrawerContent>
  </DsIndex.Drawer>
);

const openDrw = async () => {
  await userEvent.click(screen.getByTestId('drw--trigger'));
  await flush();
};

// The DS look on the lab parts (the lab Dialog's parity setup): Ark-only markup no style reads is
// ignored; the DS border-on-scroll rules read Ark's viewport, the lab ones the lab viewport.
const area = scrollAreaParity({ root: 'drawer-body' });
const BORDER_RULES = [
  ':has(VP[data-overflow-y])]:border-y',
  ':has(VP[data-overflow-y])]:border-transparent',
  ':has(VP[data-overflow-y])]:transition-colors',
  ':has(VP[data-overflow-y]:not([data-at-top]))]:border-t-border-primary-light',
  ':has(VP[data-overflow-y]:not([data-at-bottom]))]:border-b-border-primary-light',
];
const borderAliases = Object.fromEntries(
  BORDER_RULES.map(rule => [
    `[&_[data-slot=drawer-body]${rule.replace('VP', '[data-slot=dialog-viewport]')}`,
    `[&_[data-slot=drawer-body]${rule.replace('VP', '[data-slot=scroll-area-viewport]')}`,
  ]),
);
const PARITY = {
  prepare: openDrw,
  // DS content has no data-slot (Ark's `dialog-content`); the lab's is `drawer-content`.
  aliases: { 'drawer-content': 'dialog-content' },
  ignoreSlots: ['drawer-footer-controls', 'tabs', 'tabs-list', 'tabs-trigger', 'tabs-content'],
  classAliases: { ...area.classAliases, ...borderAliases },
  labOnlyClasses: {
    ...area.labOnlyClasses,
    'drawer-scroll-area-content': 'min-w-fit',
  },
};

describe('Exit complete', () => {
  afterEach(() => {
    rs.restoreAllMocks();
  });

  const backdrop = (testId = 'exit-drawer') =>
    document.querySelector(`[data-testid="${testId}--overlay"]`);
  // The kernel unmounts the content in the commit that closes it when the panel runs no animation
  // (DS: `waitForElementToBeRemoved`, Ark unmounts a tick later).
  const contentGone = () =>
    waitFor(() => expect(screen.queryByTestId('exit-drawer--content')).toBeNull());
  const flushLayers = async () => {
    for (let i = 0; i < 10; i++) {
      await act(() => new Promise(resolve => setTimeout(resolve, 20)));
    }
  };

  // jsdom has no CSS animations; make only the backdrop "animate" so it finishes last, as in a browser.
  const animateBackdrop = () => {
    const realGetComputedStyle = window.getComputedStyle.bind(window);
    rs.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) => {
      if (!element.getAttribute('data-testid')?.endsWith('--overlay')) {
        return realGetComputedStyle(element, pseudo);
      }
      return Object.defineProperties(realGetComputedStyle(element, pseudo), {
        animationName: {
          get: () => (element.getAttribute('data-state') === 'closed' ? 'exit' : 'enter'),
        },
        animationDuration: { value: '0.2s' },
        display: { value: 'block' },
      });
    });
  };

  const ExitDrawer = ({
    open,
    overlay,
    onExitComplete,
    testId = 'exit-drawer',
  }: {
    open: boolean;
    overlay?: boolean;
    onExitComplete?: () => void;
    testId?: string;
  }) => (
    <Drawer open={open} overlay={overlay} onExitComplete={onExitComplete} data-testid={testId}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Title</DrawerTitle>
        </DrawerHeader>
        <DrawerBody>Body {testId}</DrawerBody>
      </DrawerContent>
    </Drawer>
  );

  it('fires once after the drawer closes', async () => {
    const onExitComplete = rs.fn();
    const { rerender } = render(<ExitDrawer open onExitComplete={onExitComplete} />);
    rerender(<ExitDrawer open={false} onExitComplete={onExitComplete} />);
    await waitFor(() => expect(onExitComplete).toHaveBeenCalledTimes(1));
    await flushLayers();
    expect(onExitComplete).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('exit-drawer--content')).toBeNull();
    expect(backdrop()).toBeNull();
  });

  it('waits for the backdrop when it outlives the content', async () => {
    animateBackdrop();
    const onExitComplete = rs.fn();
    const { rerender } = render(<ExitDrawer open onExitComplete={onExitComplete} />);
    rerender(<ExitDrawer open={false} onExitComplete={onExitComplete} />);
    await contentGone();
    expect(onExitComplete).not.toHaveBeenCalled();
    fireEvent.animationEnd(defined(backdrop(), 'the backdrop'));
    await waitFor(() => expect(onExitComplete).toHaveBeenCalledTimes(1));
  });

  it('fires once with overlay={false}', async () => {
    const onExitComplete = rs.fn();
    const { rerender } = render(
      <ExitDrawer open overlay={false} onExitComplete={onExitComplete} />,
    );
    rerender(<ExitDrawer open={false} overlay={false} onExitComplete={onExitComplete} />);
    await waitFor(() => expect(onExitComplete).toHaveBeenCalledTimes(1));
    await flushLayers();
    expect(onExitComplete).toHaveBeenCalledTimes(1);
  });

  it('fires once when overlay turns off while the backdrop still fades', async () => {
    animateBackdrop();
    const onExitComplete = rs.fn();
    const { rerender } = render(<ExitDrawer open onExitComplete={onExitComplete} />);
    rerender(<ExitDrawer open={false} onExitComplete={onExitComplete} />);
    await contentGone();
    const fading = screen.getByTestId('exit-drawer--overlay');
    rerender(<ExitDrawer open={false} overlay={false} onExitComplete={onExitComplete} />);
    // Lab-only guard: the backdrop keeps fading and the exit is not over yet.
    expect(fading).toBeInTheDocument();
    expect(onExitComplete).not.toHaveBeenCalled();
    fireEvent.animationEnd(fading);
    await waitFor(() => expect(onExitComplete).toHaveBeenCalledTimes(1));
    await flushLayers();
    expect(onExitComplete).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('exit-drawer--overlay')).toBeNull();

    // The new value applies on the next open.
    rerender(<ExitDrawer open overlay={false} onExitComplete={onExitComplete} />);
    await screen.findByTestId('exit-drawer--content');
    expect(screen.queryByTestId('exit-drawer--overlay')).toBeNull();
  });

  it('fires once in total when the drawer reopens before the backdrop finishes', async () => {
    animateBackdrop();
    const onExitComplete = rs.fn();
    const { rerender } = render(<ExitDrawer open onExitComplete={onExitComplete} />);
    rerender(<ExitDrawer open={false} onExitComplete={onExitComplete} />);
    await contentGone();
    rerender(<ExitDrawer open onExitComplete={onExitComplete} />);
    await screen.findByTestId('exit-drawer--content');
    rerender(<ExitDrawer open={false} onExitComplete={onExitComplete} />);
    await contentGone();
    fireEvent.animationEnd(defined(backdrop(), 'the backdrop'));
    await waitFor(() => expect(onExitComplete).toHaveBeenCalledTimes(1));
    await flushLayers();
    expect(onExitComplete).toHaveBeenCalledTimes(1);
  });

  it('never fires for a drawer that was never opened', async () => {
    const onExitComplete = rs.fn();
    render(<ExitDrawer open={false} onExitComplete={onExitComplete} />);
    await flushLayers();
    expect(onExitComplete).not.toHaveBeenCalled();
  });

  it('never fires when the drawer unmounts while open', async () => {
    const onExitComplete = rs.fn();
    const { unmount } = render(<ExitDrawer open onExitComplete={onExitComplete} />);
    await flushLayers();
    expect(unmount).not.toThrow();
    await flushLayers();
    expect(onExitComplete).not.toHaveBeenCalled();
  });

  it('never fires when the drawer unmounts while the backdrop is still exiting', async () => {
    animateBackdrop();
    const onExitComplete = rs.fn();
    const { rerender, unmount } = render(<ExitDrawer open onExitComplete={onExitComplete} />);
    rerender(<ExitDrawer open={false} onExitComplete={onExitComplete} />);
    await contentGone();
    expect(unmount).not.toThrow();
    await flushLayers();
    expect(onExitComplete).not.toHaveBeenCalled();
  });

  it('fires only the closed drawer callback when two drawers are open', async () => {
    const onExitA = rs.fn();
    const onExitB = rs.fn();
    const { rerender } = render(
      <>
        <ExitDrawer open testId='a' onExitComplete={onExitA} />
        <ExitDrawer open testId='b' onExitComplete={onExitB} />
      </>,
    );
    rerender(
      <>
        <ExitDrawer open={false} testId='a' onExitComplete={onExitA} />
        <ExitDrawer open testId='b' onExitComplete={onExitB} />
      </>,
    );
    await waitFor(() => expect(onExitA).toHaveBeenCalledTimes(1));
    await flushLayers();
    expect(onExitA).toHaveBeenCalledTimes(1);
    expect(onExitB).not.toHaveBeenCalled();
    expect(screen.getByTestId('b--content')).toBeInTheDocument();
  });

  // The backdrop animates: with nothing animating, the lab's exit ends in the closing commit,
  // before a later handler can land (DS: Ark ends it a tick later).
  it('calls the latest callback when the handler changes during the exit', async () => {
    animateBackdrop();
    const first = rs.fn();
    const second = rs.fn();
    const { rerender } = render(<ExitDrawer open onExitComplete={first} />);
    rerender(<ExitDrawer open={false} onExitComplete={first} />);
    rerender(<ExitDrawer open={false} onExitComplete={second} />);
    await contentGone();
    fireEvent.animationEnd(defined(backdrop(), 'the backdrop'));
    await waitFor(() => expect(second).toHaveBeenCalledTimes(1));
    await flushLayers();
    expect(second).toHaveBeenCalledTimes(1);
    expect(first).not.toHaveBeenCalled();
  });

  it('calls the latest callback when a background re-render lands as the backdrop finishes', async () => {
    animateBackdrop();
    const calls: number[] = [];
    let setCount: (count: number) => void = () => undefined;
    const Counter = ({ open }: { open: boolean }) => {
      const [count, setCountState] = useState(0);
      useEffect(() => {
        setCount = setCountState;
      }, []);
      const handleExitComplete = () => {
        calls.push(count);
      };
      return (
        <>
          <span data-testid='count'>{count}</span>
          <ExitDrawer open={open} onExitComplete={handleExitComplete} />
        </>
      );
    };
    const { rerender } = render(<Counter open />);
    rerender(<Counter open={false} />);
    await contentGone();

    const fading = defined(backdrop(), 'the backdrop');
    const observer = new MutationObserver(() => fading.dispatchEvent(new Event('animationend')));
    observer.observe(screen.getByTestId('count'), {
      characterData: true,
      childList: true,
      subtree: true,
    });
    // A non-urgent update, as a fetch or a timer makes.
    setTimeout(() => setCount(5));
    await waitFor(() => expect(calls).toEqual([5]));
    observer.disconnect();
  });
});

describe('Look parity with components/Drawer', () => {
  for (const [name, fixture] of Object.entries(fixtures)) {
    it(`${name}, open`, async () => {
      expect(await lookParity(fixture(LAB, labSize), fixture(DS, dsSize), PARITY)).toBe('');
      await pressEscape();
    });
  }

  it('WithTabs, open', async () => {
    expect(await lookParity(labWithTabs, dsWithTabs, PARITY)).toBe('');
  });
});

describe('Public API', () => {
  it('has a lab story for every DS story', () => {
    expect(Object.keys(LabStories).sort()).toEqual(Object.keys(DsStories).sort());
  });

  it('exports these values', () => {
    expect(Object.keys(LabIndex).sort()).toEqual([
      'Drawer',
      'DrawerBody',
      'DrawerClose',
      'DrawerContent',
      'DrawerDescription',
      'DrawerFooter',
      'DrawerFooterControls',
      'DrawerHeader',
      'DrawerResizeHandle',
      'DrawerTitle',
      'DrawerTrigger',
    ]);
    // Removed (#2, #8).
    for (const name of [
      'useDrawerContext',
      'DrawerPositioner',
      'DrawerOverlay',
      'DrawerPortal',
      'drawerContentVariants',
      'drawerPositionerVariants',
      'useNestedSameKindCount',
      'DrawerAncestorIdsProvider',
    ]) {
      expect(name in LabIndex).toBe(false);
      expect(name in DsIndex).toBe(true);
    }
  });

  it('pins the props (spec §3.2) and the removed DS ones', () => {
    type DsProps = DsDrawerProps;
    type Kept =
      | 'children'
      | 'open'
      | 'modal'
      | 'overlay'
      | 'closeOnEscape'
      | 'onExitComplete'
      | 'data-testid';
    type Pins = [
      Equals<
        keyof DrawerProps,
        | Kept
        | 'defaultOpen'
        | 'onOpenChange'
        | 'closeOnInteractOutside'
        | 'id'
        | 'width'
        | 'defaultWidth'
        | 'onWidthChange'
        | 'onWidthCommit'
        | 'minWidth'
        | 'maxWidth'
        | 'dismissible'
        | 'onDismissAttempt'
        | 'onActionError'
      >,
      Equals<
        Pick<DrawerProps, Kept | 'width' | 'minWidth' | 'maxWidth'>,
        Pick<DsProps, Kept | 'width' | 'minWidth' | 'maxWidth'>
      >,
      Equals<DrawerProps['defaultWidth'], number | string | undefined>,
      Equals<
        Parameters<NonNullable<DrawerProps['onOpenChange']>>,
        [boolean, DrawerOpenChangeDetails]
      >,
      Equals<
        DrawerOpenChangeReason,
        | 'trigger-press'
        | 'close-press'
        | 'escape-key'
        | 'back'
        | 'outside-press'
        | 'focus-out'
        | 'parent-close'
        | 'shortcut'
        | 'item-press'
        | 'imperative'
        | 'swipe'
      >,
      Equals<DrawerOpenChangeDetails['reason'], DrawerOpenChangeReason>,
      Equals<
        Parameters<NonNullable<DrawerProps['onWidthChange']>>,
        [number, DrawerWidthChangeDetails]
      >,
      Equals<DrawerWidthChangeReason, 'drag' | 'step-key' | 'imperative'>,
      Equals<DrawerWidthChangeDetails['reason'], DrawerWidthChangeReason>,
      Equals<
        Parameters<NonNullable<DrawerProps['onWidthCommit']>>,
        [number, DrawerWidthCommitDetails]
      >,
      Equals<DrawerWidthCommitReason, 'drag'>,
      Equals<DrawerWidthCommitDetails, { reason: 'drag'; event?: Event; source: ChangeSource }>,
      Equals<
        Parameters<NonNullable<DrawerResizeHandleProps['onResizeStart']>>,
        [DrawerResizeStartDetails]
      >,
      Equals<DrawerResizeStartDetails, { event: MouseEvent }>,
      Equals<Extract<keyof DrawerResizeHandleProps, 'onResizeEnd'>, never>,
      Equals<Extract<keyof DsResizeHandleProps, 'onResizeEnd'>, 'onResizeEnd'>,
      Equals<Extract<keyof DrawerProps, 'closeOnOutsideClick' | 'kind'>, never>,
      Equals<Extract<keyof DrawerProps, 'onInteractOutside' | 'onEscapeKeyDown'>, never>,
      Equals<DrawerTriggerProps['value'], string | undefined>,
      Equals<DrawerContentProps['asChild'], boolean | undefined>,
      Equals<Extract<keyof DrawerContentProps, 'id'>, never>,
      Equals<DrawerCloseProps['asChild'], boolean | undefined>,
      Equals<DrawerFooterControlsProps['placement'], 'left' | 'right' | null | undefined>,
    ];
    const pins: Pins = [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
    ];
    expect(pins.every(Boolean)).toBe(true);
    const body: DrawerBodyProps = { className: 'x' };
    const header: DrawerHeaderProps = { className: 'x' };
    const title: DrawerTitleProps = { className: 'x' };
    const description: DrawerDescriptionProps = { className: 'x' };
    const footer: DrawerFooterProps = { className: 'x' };
    expect([body, header, title, description, footer]).toHaveLength(5);
    // A DS `(open: boolean) => void` handler and `onResizeStart()` still fit.
    const ds: NonNullable<DsProps['onOpenChange']> = () => undefined;
    const start: NonNullable<DsResizeHandleProps['onResizeStart']> = () => undefined;
    const lab: DrawerProps = { children: null, onOpenChange: ds };
    const handle: DrawerResizeHandleProps = { onResizeStart: start };
    expect([lab.children, handle.onResizeStart]).toHaveLength(2);
    // closeOnOutsideClick → closeOnInteractOutside (#6), kind (#7), onInteractOutside and
    // onEscapeKeyDown (#4), onResizeEnd → root onWidthCommit (#3).
    const removed = [
      false satisfies HasKey<DrawerProps, 'closeOnOutsideClick'>,
      false satisfies HasKey<DrawerProps, 'kind'>,
      false satisfies HasKey<DrawerProps, 'onInteractOutside'>,
      false satisfies HasKey<DrawerProps, 'onEscapeKeyDown'>,
      false satisfies HasKey<DrawerResizeHandleProps, 'onResizeEnd'>,
    ];
    expect(removed.every(has => !has)).toBe(true);
    // The removed types are gone from the index (#5, #8).
    expect(readFileSync(join(__dirname, 'index.ts'), 'utf8')).not.toMatch(
      /\b(DrawerKind|DrawerInteractOutsideEvent)\b/,
    );
  });
});
