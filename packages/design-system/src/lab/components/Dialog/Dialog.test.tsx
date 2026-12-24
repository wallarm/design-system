// components/Dialog/Dialog.test.tsx ported onto the lab Dialog, every case by test id, plus the
// Dialog.e2e.ts interactions that run in jsdom and the lab-only cases (width, veto, cascade, focus,
// StrictMode, types, exports, pattern, look). Replaced DS cases:
// - "auto close labelled `Close drawer`" → labelled `Close dialog` (O4);
// - "registers its content as an ancestor" (`DrawerAncestorIdsContext`, `:400-417`) → the
//   NestingContext count test (R152: the kernel cascade replaces the ancestor ids).
// Dialog.e2e.ts backdrop retry (`:236-248`) is not ported: the lab listens from open (R151).
// "Exit complete" also holds the Dialog half of components/Drawer/Drawer.test.tsx "fires once when
// overlay turns off while the backdrop still fades" (DS #517), the backdrop found by its test id,
// plus a lab-only check that the backdrop still fades (the lab exit would end early, not hang).
import { type FC, type ReactElement, type ReactNode, StrictMode, useState } from 'react';

import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { checkPattern } from '@wallarm-org/behaviors/testing';

import { Button } from '../../../components/Button';
import * as DsIndex from '../../../components/Dialog';
import type { DialogProps as DsDialogProps } from '../../../components/Dialog/Dialog';
import * as DsStories from '../../../components/Dialog/Dialog.stories';
import { Switch as DsSwitch, SwitchControl, SwitchLabel } from '../../../components/Switch';
import {
  Tabs as DsTabs,
  TabsContent as DsTabsContent,
  TabsList as DsTabsList,
  TabsTrigger as DsTabsTrigger,
} from '../../../components/Tabs';
import { captureAnalyticsClicks } from '../../../testUtils/captureAnalyticsClicks';
import { defined, ofType } from '../../testing/dom';
import { lookParity } from '../../testing/lookParity';
import { scrollAreaParity } from '../../testing/scrollAreaParity';
import type { Equals, HasKey } from '../../testing/typeEquals';
import {
  Calendar,
  CalendarBody,
  CalendarContent,
  CalendarGrids,
  CalendarTrigger,
} from '../Calendar';
import { Drawer, DrawerContent, DrawerTrigger } from '../Drawer';
import { useNestedSameKindCount } from '../Drawer/lib/NestingContext';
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
import * as LabStories from './Dialog.stories';
import type {
  DialogBodyProps,
  DialogCloseProps,
  DialogContentProps,
  DialogDescriptionProps,
  DialogFooterControlsProps,
  DialogFooterProps,
  DialogHeaderProps,
  DialogOpenChangeDetails,
  DialogOpenChangeReason,
  DialogProps,
  DialogTitleProps,
  DialogTriggerProps,
} from './index';
import * as LabIndex from './index';
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogFooterControls,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from './index';

const frame = () => act(() => new Promise(resolve => requestAnimationFrame(resolve)));
const frames = async (n = 2) => {
  for (let i = 0; i < n; i++) await frame();
};
const flush = async () => {
  await frames(2);
  await act(() => new Promise(resolve => setTimeout(resolve, 0)));
};

function mouse(type: string, target: Element) {
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, composed: true, pointerType: 'mouse', button: 0 }),
  );
}
// A mouse press: the layers dismiss a frame after pointerdown.
async function press(target: Element) {
  act(() => {
    mouse('pointerdown', target);
    mouse('pointerup', target);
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

// Unmounted first (before RTL's own cleanup): an open dialog leaves nothing behind.
afterEach(() => {
  cleanup();
  pageClean();
});

const Basic: FC<Omit<DialogProps, 'children'>> = props => (
  <Dialog data-testid='dialog' {...props}>
    <DialogTrigger>Open</DialogTrigger>
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Title</DialogTitle>
      </DialogHeader>
      <DialogBody>Body</DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button data-testid='cancel'>Cancel</Button>
        </DialogClose>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);

async function open(id = 'dialog') {
  fireEvent.click(screen.getByTestId(`${id}--trigger`));
  await flush();
}

describe('Attribute pass-through', () => {
  it('forwards consumer attributes to the DialogContent element', async () => {
    render(
      <Dialog defaultOpen data-testid='dialog'>
        <DialogContent
          aria-describedby='custom-desc'
          data-analytics-id='DIALOG_CONTENT'
          className='custom-class'
        >
          <DialogHeader>
            <DialogTitle>Title</DialogTitle>
          </DialogHeader>
          <DialogBody>Body</DialogBody>
        </DialogContent>
      </Dialog>,
    );
    await flush();
    const content = screen.getByTestId('dialog--content');
    expect(content).toHaveAttribute('data-analytics-id', 'DIALOG_CONTENT');
    expect(content).toHaveAttribute('aria-describedby', 'custom-desc');
    expect(content).toHaveClass('custom-class');
    expect(content).toHaveAttribute('role', 'dialog');
  });

  it('forwards data-analytics-id to the default DialogTrigger <button>', () => {
    render(
      <Dialog>
        <DialogTrigger data-testid='trigger' data-analytics-id='OPEN_DIALOG'>
          Open
        </DialogTrigger>
        <DialogContent>
          <DialogBody>Body</DialogBody>
        </DialogContent>
      </Dialog>,
    );
    const trigger = screen.getByTestId('trigger');
    expect(trigger.tagName).toBe('BUTTON');
    expect(trigger).toHaveAttribute('data-analytics-id', 'OPEN_DIALOG');
  });

  it('forwards data-analytics-props verbatim on the DialogTrigger', () => {
    const payload = JSON.stringify({ feature: 'host', action: 'open' });
    render(
      <Dialog>
        <DialogTrigger
          data-testid='trigger'
          data-analytics-id='OPEN_DIALOG'
          data-analytics-props={payload}
        >
          Open
        </DialogTrigger>
        <DialogContent>
          <DialogBody>Body</DialogBody>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.getByTestId('trigger')).toHaveAttribute('data-analytics-props', payload);
  });

  it('preserves analytics on a Button wrapped by DialogTrigger asChild', () => {
    render(
      <Dialog>
        <DialogTrigger asChild>
          <Button data-testid='trigger' data-analytics-id='OPEN_VIA_CHILD'>
            Open
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogBody>Body</DialogBody>
        </DialogContent>
      </Dialog>,
    );
    const trigger = screen.getByTestId('trigger');
    expect(trigger.tagName).toBe('BUTTON');
    expect(trigger).toHaveAttribute('data-analytics-id', 'OPEN_VIA_CHILD');
  });

  it('forwards data-analytics-id and -props to the default DialogClose icon <button>', async () => {
    const payload = JSON.stringify({ feature: 'host', action: 'close' });
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Title</DialogTitle>
            <DialogClose
              data-testid='close'
              data-analytics-id='CLOSE_DIALOG'
              data-analytics-props={payload}
            />
          </DialogHeader>
          <DialogBody>Body</DialogBody>
        </DialogContent>
      </Dialog>,
    );
    await flush();
    const close = screen.getByTestId('close');
    expect(close.tagName).toBe('BUTTON');
    expect(close).toHaveAttribute('data-analytics-id', 'CLOSE_DIALOG');
    expect(close).toHaveAttribute('data-analytics-props', payload);
  });

  it('preserves analytics on the footer buttons, and none of the trigger strands on them', async () => {
    render(
      <Dialog defaultOpen>
        <DialogTrigger data-testid='trigger' data-analytics-id='OPEN_DIALOG'>
          Open
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Title</DialogTitle>
          </DialogHeader>
          <DialogBody>Body</DialogBody>
          <DialogFooter>
            <DialogClose asChild>
              <Button data-testid='cancel' data-analytics-id='CANCEL_DIALOG'>
                Cancel
              </Button>
            </DialogClose>
            <Button data-testid='confirm' data-analytics-id='CONFIRM_DIALOG'>
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>,
    );
    await flush();
    expect(screen.getByTestId('trigger')).toHaveAttribute('data-analytics-id', 'OPEN_DIALOG');
    expect(screen.getByTestId('cancel').tagName).toBe('BUTTON');
    expect(screen.getByTestId('cancel')).toHaveAttribute('data-analytics-id', 'CANCEL_DIALOG');
    expect(screen.getByTestId('confirm')).toHaveAttribute('data-analytics-id', 'CONFIRM_DIALOG');
  });

  it('an explicit DialogClose inside DialogHeader suppresses the auto-rendered close', async () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Title</DialogTitle>
            <DialogClose data-testid='close' data-analytics-id='CLOSE_DIALOG' />
          </DialogHeader>
          <DialogBody>Body</DialogBody>
        </DialogContent>
      </Dialog>,
    );
    await flush();
    const closes = screen.getAllByLabelText('Close dialog');
    expect(closes).toHaveLength(1);
    expect(closes[0]).toBe(screen.getByTestId('close'));
  });

  it('DialogHeader auto-renders a default close labelled "Close dialog" (O4; DS: "Close drawer")', async () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Title</DialogTitle>
          </DialogHeader>
          <DialogBody>Body</DialogBody>
        </DialogContent>
      </Dialog>,
    );
    await flush();
    const close = screen.getByLabelText('Close dialog');
    expect(close.tagName).toBe('BUTTON');
    expect(close).not.toHaveAttribute('data-analytics-id');
    expect(screen.queryByLabelText('Close drawer')).toBeNull();
  });

  it('default DialogClose keeps the DS ghost/neutral styling', async () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Title</DialogTitle>
            <DialogClose data-testid='close' />
          </DialogHeader>
        </DialogContent>
      </Dialog>,
    );
    await flush();
    const close = screen.getByTestId('close');
    expect(close.className).toContain('bg-transparent');
    expect(close).not.toHaveAttribute('color');
  });

  it('preserves analytics across open and close; the close click does not bubble (gap)', async () => {
    const captured = captureAnalyticsClicks();
    render(
      <Dialog>
        <DialogTrigger asChild>
          <Button data-testid='trigger' data-analytics-id='OPEN_DIALOG'>
            Open
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Title</DialogTitle>
            <DialogClose data-testid='close' data-analytics-id='CLOSE_DIALOG' />
          </DialogHeader>
          <DialogBody>Body</DialogBody>
        </DialogContent>
      </Dialog>,
    );
    await userEvent.click(screen.getByTestId('trigger'));
    await flush();
    const close = await screen.findByTestId('close');
    expect(close).toHaveAttribute('data-analytics-id', 'CLOSE_DIALOG');
    await userEvent.click(close);
    await flush();
    expect(screen.getByTestId('trigger')).toHaveAttribute('data-analytics-id', 'OPEN_DIALOG');
    // The close stops its click's bubbling (Zag parity, kernel Task 3): a document bubble listener
    // hears the open only. Named in ANALYTICS_GAPS.md; DS has the same gap.
    expect(captured.mock.calls.map(([id]) => id)).toEqual(['OPEN_DIALOG']);
  });
});

describe('DialogHeader grouping and descriptions', () => {
  it('stacks DialogTitle and DialogDescription in a column, the description cascading its test id', async () => {
    render(
      <Dialog data-testid='dialog' defaultOpen>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Title</DialogTitle>
            <DialogDescription>Supporting text</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>,
    );
    await flush();
    const description = screen.getByTestId('dialog--description');
    expect(description).toHaveAttribute('data-slot', 'drawer-description');
    const title = screen.getByText('Title');
    expect(title.parentElement).toBe(description.parentElement);
    expect(title.parentElement?.className).toContain('flex-col');
  });

  it('keeps a trailing non-title child as a row sibling', async () => {
    render(
      <Dialog data-testid='dialog' defaultOpen>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Title</DialogTitle>
            <DialogDescription>Supporting text</DialogDescription>
            <button type='button' data-testid='extra'>
              Extra action
            </button>
          </DialogHeader>
        </DialogContent>
      </Dialog>,
    );
    await flush();
    expect(screen.getByTestId('extra').parentElement).not.toBe(
      screen.getByTestId('dialog--description').parentElement,
    );
  });

  it('wires aria-labelledby and aria-describedby to the title and description', async () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Title</DialogTitle>
            <DialogDescription>Supporting text</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>,
    );
    await flush();
    const dialog = screen.getByRole('dialog');
    const describedBy = dialog.getAttribute('aria-describedby') ?? '';
    expect(document.getElementById(describedBy)).toHaveTextContent('Supporting text');
    expect(dialog).toHaveAccessibleName('Title');
  });

  it('has no aria-describedby without a DialogDescription, from the first render (O7)', () => {
    render(
      <Dialog defaultOpen>
        <DialogTrigger data-testid='trigger'>Open</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Title</DialogTitle>
          </DialogHeader>
        </DialogContent>
      </Dialog>,
    );
    // No frame waited: Zag reserves both ids for a frame.
    const dialog = screen.getByRole('dialog');
    expect(dialog).not.toHaveAttribute('aria-describedby');
    expect(document.getElementById(dialog.getAttribute('aria-labelledby') ?? '')).not.toBeNull();
  });

  it('the trigger names the content in aria-controls only while it is mounted (O7)', async () => {
    render(<Basic />);
    const trigger = screen.getByTestId('dialog--trigger');
    expect(trigger).not.toHaveAttribute('aria-controls');
    await open();
    expect(trigger.getAttribute('aria-controls')).toBe(screen.getByTestId('dialog--content').id);
    await pressEscape();
    expect(trigger).not.toHaveAttribute('aria-controls');
  });

  it('the root id seeds the part ids', async () => {
    render(<Basic id='confirm' />);
    await open();
    expect(screen.getByTestId('dialog--content')).toHaveAttribute('id', 'confirm-content');
    expect(screen.getByTestId('dialog--trigger')).toHaveAttribute('id', 'confirm-trigger');
    expect(screen.getByTestId('dialog--title')).toHaveAttribute('id', 'confirm-title');
  });
});

// Replaces the DS DrawerAncestorIdsContext test (R152): the push-back count, per kind, transitive.
describe('Nesting', () => {
  const Count = ({ id }: { id: string }) => (
    <span data-testid={id}>{useNestedSameKindCount()}</span>
  );

  it('counts open nested dialogs transitively (data-has-nested-same, --nested-same-kind-count)', async () => {
    render(
      <Dialog data-testid='l1'>
        <DialogTrigger>One</DialogTrigger>
        <DialogContent>
          <Count id='count-1' />
          <Dialog data-testid='l2'>
            <DialogTrigger>Two</DialogTrigger>
            <DialogContent>
              <Dialog data-testid='l3'>
                <DialogTrigger>Three</DialogTrigger>
                <DialogContent>
                  <DialogClose asChild>
                    <Button>Back</Button>
                  </DialogClose>
                </DialogContent>
              </Dialog>
            </DialogContent>
          </Dialog>
        </DialogContent>
      </Dialog>,
    );
    await open('l1');
    const l1 = screen.getByTestId('l1--content');
    expect(l1).not.toHaveAttribute('data-has-nested-same');
    expect(l1.style.getPropertyValue('--nested-same-kind-count')).toBe('0');
    await open('l2');
    expect(l1).toHaveAttribute('data-has-nested-same', '');
    expect(l1.style.getPropertyValue('--nested-same-kind-count')).toBe('1');
    expect(screen.getByTestId('count-1')).toHaveTextContent('1');
    await open('l3');
    expect(l1.style.getPropertyValue('--nested-same-kind-count')).toBe('2');
    expect(screen.getByTestId('l2--content')).toHaveAttribute('data-has-nested-same', '');
    expect(
      screen.getByTestId('l2--content').style.getPropertyValue('--nested-same-kind-count'),
    ).toBe('1');
    await press(screen.getByRole('button', { name: 'Back' }));
    expect(byId('l3--content')).toBeNull();
    expect(l1.style.getPropertyValue('--nested-same-kind-count')).toBe('1');
    expect(screen.getByTestId('l2--content')).not.toHaveAttribute('data-has-nested-same');
    // Back returns focus to the level-3 trigger, and level 2 takes Escape again.
    expect(document.activeElement).toBe(screen.getByTestId('l3--trigger'));
    await pressEscape();
    expect(byId('l2--content')).toBeNull();
    expect(l1).not.toHaveAttribute('data-has-nested-same');
    await pressEscape();
  });

  it('nested dialogs open in one commit trap focus in the inner one', async () => {
    render(
      <Dialog data-testid='outer' defaultOpen>
        <DialogContent>
          <Button data-testid='outer-button'>Outer</Button>
          <Dialog data-testid='inner' defaultOpen>
            <DialogContent>
              <Button data-testid='inner-first'>First</Button>
              <Button data-testid='inner-last'>Last</Button>
            </DialogContent>
          </Dialog>
        </DialogContent>
      </Dialog>,
    );
    await flush();
    expect(screen.getByTestId('inner--content')).toContainElement(
      ofType(document.activeElement, HTMLElement, 'the focused element'),
    );
    screen.getByTestId('inner-last').focus();
    await userEvent.tab();
    expect(document.activeElement).toBe(screen.getByTestId('inner-first'));
  });

  it('Dialog > Drawer: a nested Drawer does not push the dialog back (Dialog.e2e.ts)', async () => {
    render(
      <Dialog data-testid='dialog'>
        <DialogTrigger>Open dialog</DialogTrigger>
        <DialogContent>
          <DialogBody>
            <Drawer data-testid='drawer'>
              <DrawerTrigger>Open drawer</DrawerTrigger>
              <DrawerContent>Drawer</DrawerContent>
            </Drawer>
          </DialogBody>
        </DialogContent>
      </Dialog>,
    );
    await open('dialog');
    await open('drawer');
    expect(screen.getByTestId('drawer--content')).toBeInTheDocument();
    expect(screen.getByTestId('dialog--content')).not.toHaveAttribute('data-has-nested-same');
    expect(
      screen.getByTestId('dialog--content').style.getPropertyValue('--nested-same-kind-count'),
    ).toBe('0');
    // The drawer is the dialog's logical child: Escape closes it first.
    await pressEscape();
    expect(byId('drawer--content')).toBeNull();
    expect(screen.getByTestId('dialog--content')).toBeInTheDocument();
    await pressEscape();
  });
});

describe('Interactions (Dialog.e2e.ts)', () => {
  it('the trigger opens it; focus moves to the header close; the close tooltip stays shut', async () => {
    render(<Basic />);
    expect(byId('dialog--content')).toBeNull();
    await open();
    expect(screen.getByTestId('dialog--content')).toHaveAttribute('data-state', 'open');
    expect(document.activeElement).toBe(screen.getByTestId('dialog--close'));
    expect(screen.queryByRole('tooltip')).toBeNull();
    await pressEscape();
  });

  it('a backdrop press closes it at once (no retry) and returns focus to the trigger', async () => {
    const onOpenChange = rs.fn();
    render(<Basic onOpenChange={onOpenChange} />);
    await open();
    await press(screen.getByTestId('dialog--overlay'));
    expect(byId('dialog--content')).toBeNull();
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'outside-press' }),
    );
    expect(document.activeElement).toBe(screen.getByTestId('dialog--trigger'));
  });

  it('closeOnInteractOutside={false} keeps it open on a backdrop press', async () => {
    render(<Basic closeOnInteractOutside={false} />);
    await open();
    await press(screen.getByTestId('dialog--overlay'));
    expect(screen.getByTestId('dialog--content')).toBeInTheDocument();
    await pressEscape();
  });

  it('the header close and a footer DialogClose close it', async () => {
    render(<Basic />);
    await open();
    await press(screen.getByTestId('dialog--close'));
    expect(byId('dialog--content')).toBeNull();
    await open();
    await press(screen.getByTestId('cancel'));
    expect(byId('dialog--content')).toBeNull();
  });

  it('Escape closes it; closeOnEscape={false} keeps it open and takes the key', async () => {
    const { unmount } = render(<Basic />);
    await open();
    await pressEscape();
    expect(byId('dialog--content')).toBeNull();
    unmount();

    const outer = rs.fn();
    render(
      <Dialog data-testid='outer' defaultOpen onOpenChange={outer}>
        <DialogContent>
          <Basic closeOnEscape={false} />
        </DialogContent>
      </Dialog>,
    );
    await flush();
    await open();
    await pressEscape();
    expect(screen.getByTestId('dialog--content')).toBeInTheDocument();
    expect(outer).not.toHaveBeenCalled();
    // The tooltip shows no ESC key.
    expect(screen.getByTestId('outer--content')).toBeInTheDocument();
    await press(screen.getByTestId('cancel'));
    await pressEscape();
  });

  it('a trigger in the header opens a nested dialog over it', async () => {
    render(
      <Dialog data-testid='l1'>
        <DialogTrigger>One</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Level 1</DialogTitle>
            <Dialog data-testid='l2'>
              <DialogTrigger>Two</DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Level 2</DialogTitle>
                </DialogHeader>
              </DialogContent>
            </Dialog>
          </DialogHeader>
        </DialogContent>
      </Dialog>,
    );
    await open('l1');
    await open('l2');
    expect(screen.getByTestId('l2--content')).toBeInTheDocument();
    expect(screen.getByTestId('l2--positioner').style.getPropertyValue('--layer-index')).toBe('1');
    expect(screen.getByTestId('l2--overlay').style.getPropertyValue('--layer-index')).toBe('1');
    // Level 1 is inert under level 2; Escape closes the top one only.
    expect(screen.getByTestId('l1--positioner')).toHaveAttribute('inert');
    await pressEscape();
    expect(byId('l2--content')).toBeNull();
    expect(screen.getByTestId('l1--content')).toBeInTheDocument();
    expect(screen.getByTestId('l1--positioner')).not.toHaveAttribute('inert');
    await pressEscape();
  });

  it('closing the parent closes the nested dialog with parent-close', async () => {
    const inner = rs.fn();
    const tree = (open: boolean) => (
      <Dialog data-testid='l1' open={open}>
        <DialogContent>
          <Dialog data-testid='l2' defaultOpen onOpenChange={inner}>
            <DialogContent>Inner</DialogContent>
          </Dialog>
        </DialogContent>
      </Dialog>
    );
    const { rerender } = render(tree(true));
    await flush();
    expect(screen.getByTestId('l2--content')).toBeInTheDocument();
    rerender(tree(false));
    await flush();
    expect(inner).toHaveBeenCalledTimes(1);
    expect(inner).toHaveBeenCalledWith(false, expect.objectContaining({ reason: 'parent-close' }));
    expect(byId('l2--content')).toBeNull();
    expect(document.querySelectorAll('[inert]')).toHaveLength(0);
  });

  it('a press on the lower backdrop closes only the top dialog', async () => {
    const outer = rs.fn();
    const inner = rs.fn();
    render(
      <Dialog data-testid='l1' defaultOpen onOpenChange={outer}>
        <DialogContent>
          <Dialog data-testid='l2' defaultOpen onOpenChange={inner}>
            <DialogContent>Inner</DialogContent>
          </Dialog>
        </DialogContent>
      </Dialog>,
    );
    await flush();
    await press(screen.getByTestId('l1--overlay'));
    expect(inner).toHaveBeenCalledTimes(1);
    expect(inner).toHaveBeenCalledWith(false, expect.objectContaining({ reason: 'outside-press' }));
    expect(outer).not.toHaveBeenCalled();
    expect(byId('l2--content')).toBeNull();
    expect(screen.getByTestId('l1--content')).toBeInTheDocument();
    await pressEscape();
  });

  it('a lab Select and DropdownMenu in a nested dialog open above it, work, and close on their own', async () => {
    const collection = createListCollection({
      items: [
        { label: 'React', value: 'react' },
        { label: 'Vue', value: 'vue' },
      ],
    });
    const onSelect = rs.fn();
    render(
      <Dialog data-testid='l1'>
        <DialogTrigger>One</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Level 1</DialogTitle>
            <Dialog data-testid='l2'>
              <DialogTrigger>Two</DialogTrigger>
              <DialogContent>
                <DialogBody>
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
                </DialogBody>
              </DialogContent>
            </Dialog>
          </DialogHeader>
        </DialogContent>
      </Dialog>,
    );
    await open('l1');
    await open('l2');
    await userEvent.click(screen.getByTestId('select-trigger'));
    await flush();
    const list = screen.getByTestId('nested-select--content');
    expect(list.closest('[inert]')).toBeNull();
    // Escape with the Select open closes the Select only.
    await pressEscape();
    expect(byId('nested-select--content')).toBeNull();
    expect(screen.getByTestId('l2--content')).toBeInTheDocument();
    await userEvent.click(screen.getByTestId('select-trigger'));
    await flush();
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
    expect(screen.getByTestId('l2--content')).toBeInTheDocument();
    await pressEscape();
    await pressEscape();
  });

  it('a lab Calendar in a nested dialog takes focus on open; Escape closes the calendar only', async () => {
    render(
      <Dialog data-testid='l1'>
        <DialogTrigger>One</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Level 1</DialogTitle>
            <Dialog data-testid='l2'>
              <DialogTrigger>Two</DialogTrigger>
              <DialogContent>
                <DialogBody>
                  <Calendar data-testid='nested-calendar'>
                    <CalendarTrigger>
                      <Button>Open calendar</Button>
                    </CalendarTrigger>
                    <CalendarContent>
                      <CalendarBody>
                        <CalendarGrids />
                      </CalendarBody>
                    </CalendarContent>
                  </Calendar>
                </DialogBody>
              </DialogContent>
            </Dialog>
          </DialogHeader>
        </DialogContent>
      </Dialog>,
    );
    await open('l1');
    await open('l2');
    await userEvent.click(screen.getByTestId('nested-calendar--trigger'));
    await flush();
    await frames();
    const content = screen.getByTestId('nested-calendar--content');
    expect(content.closest('[inert]')).toBeNull();
    // The open focuses the tab-stop day inside the calendar.
    expect(content.contains(document.activeElement)).toBe(true);
    expect(document.activeElement?.hasAttribute('data-value')).toBe(true);
    await pressEscape();
    expect(byId('nested-calendar--content')?.getAttribute('data-state') ?? 'closed').toBe('closed');
    expect(screen.getByTestId('l2--content')).toBeInTheDocument();
    expect(screen.getByTestId('l1--content')).toBeInTheDocument();
    expect(document.activeElement).toBe(screen.getByTestId('nested-calendar--trigger'));
    await pressEscape();
    await pressEscape();
  });
});

describe('Props', () => {
  it('a width change after mount re-renders the width (O2)', async () => {
    const { rerender } = render(<Basic defaultOpen width={400} />);
    await flush();
    expect(screen.getByTestId('dialog--content').style.width).toBe('400px');
    rerender(<Basic defaultOpen width='50%' />);
    expect(screen.getByTestId('dialog--content').style.width).toBe('50%');
    await pressEscape();
  });

  it('defaults to 560 px, with the backdrop; overlay={false} renders none', async () => {
    const { unmount } = render(<Basic defaultOpen />);
    await flush();
    expect(screen.getByTestId('dialog--content').style.width).toBe('560px');
    expect(screen.getByTestId('dialog--overlay')).toHaveAttribute('data-slot', 'dialog-backdrop');
    await pressEscape();
    unmount();
    render(<Basic defaultOpen overlay={false} />);
    await flush();
    expect(byId('dialog--overlay')).toBeNull();
    expect(screen.getByTestId('dialog--positioner')).toHaveAttribute(
      'data-slot',
      'dialog-positioner',
    );
    await pressEscape();
  });

  it('controlled: every close path reports its reason and stays open until the owner closes it', async () => {
    const onOpenChange = rs.fn();
    render(<Basic open onOpenChange={onOpenChange} />);
    await flush();
    await pressEscape();
    await press(screen.getByTestId('dialog--overlay'));
    await press(screen.getByTestId('cancel'));
    expect(onOpenChange.mock.calls.map(([open, details]) => [open, details.reason])).toEqual([
      [false, 'escape-key'],
      [false, 'outside-press'],
      [false, 'close-press'],
    ]);
    expect(screen.getByTestId('dialog--content')).toBeInTheDocument();
  });
});

describe('details.cancel() keeps it open, uncontrolled (Review Focus 4)', () => {
  const keepOpen = (open: boolean, details: DialogOpenChangeDetails) => {
    if (!open) details.cancel();
  };

  for (const [reason, close] of [
    ['escape-key', () => pressEscape()],
    ['outside-press', () => press(screen.getByTestId('dialog--overlay'))],
    ['close-press', () => press(screen.getByTestId('dialog--close'))],
  ] as const) {
    it(reason, async () => {
      const onOpenChange = rs.fn(keepOpen);
      const { unmount } = render(<Basic onOpenChange={onOpenChange} />);
      await open();
      onOpenChange.mockClear();
      await close();
      expect(onOpenChange).toHaveBeenCalledWith(false, expect.objectContaining({ reason }));
      expect(onOpenChange.mock.calls[0]?.[1].canceled).toBe(true);
      expect(screen.getByTestId('dialog--content')).toHaveAttribute('data-state', 'open');
      unmount();
    });
  }
});

describe("A close part's action", () => {
  it.each([
    ['Dialog', Dialog, DialogContent, false],
    ['Dialog asChild', Dialog, DialogContent, true],
    ['Drawer', Drawer, DrawerContent, false],
  ] as const)(
    '%s waits for it, stays open when it fails and closes when it resolves',
    async (_name, Root, Content, asChild) => {
      const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
      const onActionError = rs.fn();
      const answers = [Promise.reject('offline'), Promise.resolve()];
      render(
        <Root defaultOpen onActionError={onActionError} data-testid='panel'>
          <Content aria-label='Rule'>
            <DialogClose asChild={asChild} action={() => answers.shift()}>
              {asChild ? <button type='button'>Save</button> : undefined}
            </DialogClose>
          </Content>
        </Root>,
      );
      const close = screen.getByTestId('panel--close');
      fireEvent.click(close);
      expect(close).toHaveAttribute('data-pending');
      await act(async () => undefined);
      expect(onActionError.mock.calls).toEqual([['offline']]);
      expect(close).not.toHaveAttribute('data-pending');
      fireEvent.click(close);
      await act(async () => undefined);
      expect(screen.queryByTestId('panel--content')).toBeNull();
      warn.mockRestore();
    },
  );
});

describe('Test ids and slots', () => {
  it('a consumer data-testid on DialogContent wins over --content (O1)', async () => {
    render(
      <Dialog data-testid='dialog' defaultOpen>
        <DialogContent data-testid='mine'>Body</DialogContent>
      </Dialog>,
    );
    await flush();
    expect(screen.getByTestId('mine')).toHaveAttribute('role', 'dialog');
    expect(byId('dialog--content')).toBeNull();
  });

  it('DialogClose asChild gets the cascaded --close (O5)', async () => {
    render(
      <Dialog data-testid='dialog' defaultOpen>
        <DialogContent>
          <DialogClose asChild>
            <Button>Cancel</Button>
          </DialogClose>
        </DialogContent>
      </Dialog>,
    );
    await flush();
    expect(screen.getByTestId('dialog--close')).toHaveTextContent('Cancel');
    expect(screen.getByTestId('dialog--close')).toHaveAttribute('data-slot', 'drawer-close');
  });

  it('a consumer data-slot on DialogContent does not land (#6)', async () => {
    render(
      <Dialog data-testid='dialog' defaultOpen>
        <DialogContent {...{ 'data-slot': 'keyboard-shortcuts-dialog' }}>Body</DialogContent>
      </Dialog>,
    );
    await flush();
    expect(screen.getByTestId('dialog--content')).toHaveAttribute('data-slot', 'dialog-content');
  });

  it('a default DialogClose inside DialogBody derives d--close (DS: d--body--close; #11)', async () => {
    render(
      <Dialog data-testid='d' defaultOpen>
        <DialogContent>
          <DialogBody>
            <DialogClose />
          </DialogBody>
        </DialogContent>
      </Dialog>,
    );
    await flush();
    expect(screen.getByTestId('d--close')).toHaveAttribute('aria-label', 'Close dialog');
    expect(byId('d--body--close')).toBeNull();
    expect(screen.getByTestId('d--body')).toHaveAttribute('data-slot', 'drawer-body');
  });

  it('the inner parts take className and rest props (new)', async () => {
    render(
      <Dialog data-testid='d' defaultOpen>
        <DialogContent>
          <DialogHeader className='h-extra' data-analytics-id='HEADER'>
            <DialogTitle className='t-extra'>T</DialogTitle>
          </DialogHeader>
          <DialogBody className='b-extra'>Body</DialogBody>
          <DialogFooter className='f-extra'>
            <DialogFooterControls placement='left' className='fc-extra'>
              x
            </DialogFooterControls>
          </DialogFooter>
        </DialogContent>
      </Dialog>,
    );
    await flush();
    expect(screen.getByTestId('d--header')).toHaveClass('h-extra');
    expect(screen.getByTestId('d--header')).toHaveAttribute('data-analytics-id', 'HEADER');
    expect(screen.getByTestId('d--title')).toHaveClass('t-extra');
    expect(screen.getByTestId('d--body')).toHaveClass('b-extra');
    expect(screen.getByTestId('d--footer')).toHaveClass('f-extra');
    expect(screen.getByTestId('d--footer-controls')).toHaveClass('fc-extra', 'mr-auto');
  });
});

describe('Focus', () => {
  it('a lab DropdownMenu item opens a controlled Dialog: on close, focus is on the menu trigger', async () => {
    function Flow() {
      const [open, setOpen] = useState(false);
      const handleSelect = () => setOpen(true);
      return (
        <>
          <DropdownMenu data-testid='menu'>
            <DropdownMenuTrigger asChild>
              <Button data-testid='menu-trigger'>Actions</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem data-testid='edit' onSelect={handleSelect}>
                Edit
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Dialog data-testid='dialog' open={open} onOpenChange={setOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Edit</DialogTitle>
              </DialogHeader>
            </DialogContent>
          </Dialog>
        </>
      );
    }
    render(<Flow />);
    await userEvent.click(screen.getByTestId('menu-trigger'));
    await flush();
    await userEvent.click(screen.getByTestId('edit'));
    await flush();
    expect(screen.getByTestId('dialog--content')).toBeInTheDocument();
    expect(document.activeElement).toBe(screen.getByTestId('dialog--close'));
    await pressEscape();
    expect(byId('dialog--content')).toBeNull();
    expect(document.activeElement).toBe(screen.getByTestId('menu-trigger'));
  });

  it('Tab wraps inside the content', async () => {
    render(<Basic />);
    await open();
    expect(document.activeElement).toBe(screen.getByTestId('dialog--close'));
    await userEvent.tab();
    expect(document.activeElement).toBe(screen.getByTestId('cancel'));
    await userEvent.tab();
    expect(document.activeElement).toBe(screen.getByTestId('dialog--close'));
    await userEvent.tab({ shift: true });
    expect(document.activeElement).toBe(screen.getByTestId('cancel'));
    await pressEscape();
  });

  it('under StrictMode: opens, then closes with no inert, lock or trap left', async () => {
    render(
      <StrictMode>
        <button type='button'>page</button>
        <Basic />
      </StrictMode>,
    );
    await open();
    expect(screen.getByRole('button', { name: 'page', hidden: true }).closest('[inert]')).not.toBe(
      null,
    );
    expect(document.activeElement).toBe(screen.getByTestId('dialog--close'));
    await pressEscape();
    expect(byId('dialog--content')).toBeNull();
    pageClean();
    expect(document.activeElement).toBe(screen.getByTestId('dialog--trigger'));
  });
});

describe('Pattern', () => {
  it("checkPattern(content, 'dialog') gives 0 problems", async () => {
    const { container } = render(
      <div>
        <button type='button'>before</button>
        <Basic />
        <button type='button'>after</button>
      </div>,
    );
    act(() => screen.getByTestId('dialog--trigger').focus());
    await userEvent.keyboard('{Enter}');
    await flush();
    await checkPattern(defined(container.firstElementChild, 'the root'), 'dialog', { act });
    await pressEscape();
  });
});

// What the fixtures render, which the lab and the DS kits both fit.
interface Kit {
  Dialog: FC<{ 'data-testid'?: string; overlay?: boolean; children: ReactNode }>;
  DialogTrigger: FC<{ asChild?: boolean; children: ReactNode }>;
  DialogContent: FC<{ children: ReactNode }>;
  DialogHeader: FC<{ children: ReactNode }>;
  DialogTitle: FC<{ children: ReactNode }>;
  DialogDescription: FC<{ children: ReactNode }>;
  DialogBody: FC<{ children: ReactNode }>;
  DialogFooter: FC<{ children: ReactNode }>;
  DialogFooterControls: FC<{ placement?: 'left' | 'right'; children: ReactNode }>;
  DialogClose: FC<{ asChild?: boolean; children: ReactNode }>;
}
const LAB: Kit = LabIndex;
const DS: Kit = DsIndex;

const Placeholder = ({ tall = false }: { tall?: boolean }) => (
  <div
    className={tall ? 'h-[100px] w-full rounded-12 bg-bg-surface-5' : 'h-[200px] w-full rounded-12'}
  />
);

const ROWS = Array.from({ length: 20 }, (_, i) => `row-${i}`);

// The DS story bodies (components/Dialog/Dialog.stories.tsx), the placeholder as a plain div.
const fixtures: Record<string, (K: Kit) => ReactElement> = {
  Basic: K => (
    <K.Dialog data-testid='dlg'>
      <K.DialogTrigger asChild>
        <Button variant='outline' color='neutral'>
          Open Dialog
        </Button>
      </K.DialogTrigger>
      <K.DialogContent>
        <K.DialogHeader>
          <K.DialogTitle>Dialog Title</K.DialogTitle>
        </K.DialogHeader>
        <K.DialogBody>
          <Placeholder />
        </K.DialogBody>
      </K.DialogContent>
    </K.Dialog>
  ),
  WithFooter: K => (
    <K.Dialog data-testid='dlg'>
      <K.DialogTrigger asChild>
        <Button variant='outline' color='neutral'>
          Open Dialog
        </Button>
      </K.DialogTrigger>
      <K.DialogContent>
        <K.DialogHeader>
          <K.DialogTitle>Dialog's title</K.DialogTitle>
        </K.DialogHeader>
        <K.DialogBody>
          <Placeholder />
        </K.DialogBody>
        <K.DialogFooter>
          <K.DialogFooterControls>
            <Button variant='ghost' color='neutral' size='large'>
              Button
            </Button>
            <Button variant='primary' color='brand' size='large'>
              Button
            </Button>
          </K.DialogFooterControls>
        </K.DialogFooter>
      </K.DialogContent>
    </K.Dialog>
  ),
  WithDescription: K => (
    <K.Dialog data-testid='dlg'>
      <K.DialogTrigger asChild>
        <Button variant='outline' color='neutral'>
          Open Dialog
        </Button>
      </K.DialogTrigger>
      <K.DialogContent>
        <K.DialogHeader>
          <K.DialogTitle>Dialog's title</K.DialogTitle>
          <K.DialogDescription>Description</K.DialogDescription>
        </K.DialogHeader>
        <K.DialogBody>
          <Placeholder />
        </K.DialogBody>
      </K.DialogContent>
    </K.Dialog>
  ),
  WithFooterLeftActions: K => (
    <K.Dialog data-testid='dlg'>
      <K.DialogTrigger asChild>
        <Button variant='outline' color='neutral'>
          Open with Footer Actions
        </Button>
      </K.DialogTrigger>
      <K.DialogContent>
        <K.DialogHeader>
          <K.DialogTitle>Footer with Left Actions</K.DialogTitle>
        </K.DialogHeader>
        <K.DialogBody>
          <Placeholder />
        </K.DialogBody>
        <K.DialogFooter>
          <K.DialogFooterControls placement='left'>
            <DsSwitch>
              <SwitchControl />
              <SwitchLabel>Remember choice</SwitchLabel>
            </DsSwitch>
          </K.DialogFooterControls>
          <K.DialogClose asChild>
            <Button variant='ghost' color='neutral' size='large'>
              Cancel
            </Button>
          </K.DialogClose>
        </K.DialogFooter>
      </K.DialogContent>
    </K.Dialog>
  ),
  Scrollable: K => (
    <K.Dialog data-testid='dlg'>
      <K.DialogTrigger asChild>
        <Button variant='outline' color='neutral'>
          Open Dialog with Scroll
        </Button>
      </K.DialogTrigger>
      <K.DialogContent>
        <K.DialogHeader>
          <K.DialogTitle>Scrollable Content</K.DialogTitle>
        </K.DialogHeader>
        <K.DialogBody>
          <div className='flex flex-col gap-16'>
            {ROWS.map(row => (
              <Placeholder key={row} tall />
            ))}
          </div>
        </K.DialogBody>
        <K.DialogFooter>
          <K.DialogClose asChild>
            <Button variant='ghost' color='neutral' size='large'>
              Close
            </Button>
          </K.DialogClose>
        </K.DialogFooter>
      </K.DialogContent>
    </K.Dialog>
  ),
  NoOverlay: K => (
    <K.Dialog data-testid='dlg' overlay={false}>
      <K.DialogTrigger asChild>
        <Button variant='outline' color='neutral'>
          Open without Overlay
        </Button>
      </K.DialogTrigger>
      <K.DialogContent>
        <K.DialogHeader>
          <K.DialogTitle>No Overlay</K.DialogTitle>
        </K.DialogHeader>
        <K.DialogBody>
          <div className='py-12'>
            <p>This dialog has no overlay backdrop.</p>
          </div>
        </K.DialogBody>
      </K.DialogContent>
    </K.Dialog>
  ),
};

// WithTabs: DS `Tabs asChild` clones its children's provider and renders no element; the lab Tabs
// root is a `display: contents` div (ignored below), so the header, list and body are laid out
// as the content's own flex items in both.
const labWithTabs = (
  <Dialog data-testid='dlg' width={960}>
    <DialogTrigger asChild>
      <Button variant='outline' color='neutral'>
        Open Dialog with Tabs
      </Button>
    </DialogTrigger>
    <DialogContent>
      <Tabs defaultValue='tab1' className='contents'>
        <DialogHeader>
          <DialogTitle>Tabbed Content</DialogTitle>
        </DialogHeader>
        <TabsList>
          <TabsTrigger value='tab1'>General</TabsTrigger>
          <TabsTrigger value='tab2'>Settings</TabsTrigger>
        </TabsList>
        <DialogBody>
          <TabsContent value='tab1'>
            <Placeholder />
          </TabsContent>
        </DialogBody>
      </Tabs>
    </DialogContent>
  </Dialog>
);
const dsWithTabs = (
  <DsIndex.Dialog data-testid='dlg' width={960}>
    <DsIndex.DialogTrigger asChild>
      <Button variant='outline' color='neutral'>
        Open Dialog with Tabs
      </Button>
    </DsIndex.DialogTrigger>
    <DsIndex.DialogContent>
      <DsTabs defaultValue='tab1' asChild>
        <DsIndex.DialogHeader>
          <DsIndex.DialogTitle>Tabbed Content</DsIndex.DialogTitle>
        </DsIndex.DialogHeader>
        <DsTabsList>
          <DsTabsTrigger value='tab1'>General</DsTabsTrigger>
          <DsTabsTrigger value='tab2'>Settings</DsTabsTrigger>
        </DsTabsList>
        <DsIndex.DialogBody>
          <DsTabsContent value='tab1'>
            <Placeholder />
          </DsTabsContent>
        </DsIndex.DialogBody>
      </DsTabs>
    </DsIndex.DialogContent>
  </DsIndex.Dialog>
);

const openDlg = async () => {
  await userEvent.click(screen.getByTestId('dlg--trigger'));
  await flush();
};

// The DS look on the lab parts. Ark-only markup that no style reads is ignored; the lab ScrollArea
// root carries the `drawer-body` slot and its content the `drawer-scroll-area-content` slot.
const area = scrollAreaParity({ root: 'drawer-body' });
// DS `drawerContentVariants` reads Ark's viewport (`[data-part=viewport]`, read as `dialog-viewport`
// in the content's scope); the lab reads the lab ScrollArea viewport by its slot.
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
  prepare: openDlg,
  // The kernel's scroll-area parts vs Ark's; the tooltip's trigger state on the close.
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

  const ExitDialog = ({
    open,
    overlay,
    onExitComplete,
  }: {
    open: boolean;
    overlay?: boolean;
    onExitComplete?: () => void;
  }) => (
    <Dialog open={open} overlay={overlay} onExitComplete={onExitComplete} data-testid='exit-dialog'>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Title</DialogTitle>
        </DialogHeader>
        <DialogBody>Body</DialogBody>
      </DialogContent>
    </Dialog>
  );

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
      const style = realGetComputedStyle(element, pseudo);
      return Object.defineProperties(style, {
        animationName: {
          get: () => (element.getAttribute('data-state') === 'closed' ? 'exit' : 'enter'),
        },
        animationDuration: { value: '0.2s' },
        display: { value: 'block' },
      });
    });
  };

  it('forwards onExitComplete', async () => {
    const onExitComplete = rs.fn();
    const { rerender } = render(<ExitDialog open onExitComplete={onExitComplete} />);
    rerender(<ExitDialog open={false} onExitComplete={onExitComplete} />);
    await waitFor(() => expect(onExitComplete).toHaveBeenCalledTimes(1));
    await flushLayers();
    expect(onExitComplete).toHaveBeenCalledTimes(1);
  });

  it('fires once when overlay turns off while the backdrop still fades', async () => {
    animateBackdrop();
    const onExitComplete = rs.fn();
    const { rerender } = render(<ExitDialog open onExitComplete={onExitComplete} />);
    rerender(<ExitDialog open={false} onExitComplete={onExitComplete} />);
    await waitFor(() => expect(screen.queryByTestId('exit-dialog--content')).toBeNull());
    expect(onExitComplete).not.toHaveBeenCalled();
    const fading = screen.getByTestId('exit-dialog--overlay');
    rerender(<ExitDialog open={false} overlay={false} onExitComplete={onExitComplete} />);
    // Lab-only guard: the backdrop keeps fading and the exit is not over yet.
    expect(fading).toBeInTheDocument();
    expect(onExitComplete).not.toHaveBeenCalled();
    fireEvent.animationEnd(fading);
    await waitFor(() => expect(onExitComplete).toHaveBeenCalledTimes(1));
    await flushLayers();
    expect(onExitComplete).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('exit-dialog--overlay')).toBeNull();

    // The new value applies on the next open.
    rerender(<ExitDialog open overlay={false} onExitComplete={onExitComplete} />);
    await screen.findByTestId('exit-dialog--content');
    expect(screen.queryByTestId('exit-dialog--overlay')).toBeNull();
  });
});

describe('Look parity with components/Dialog', () => {
  for (const [name, fixture] of Object.entries(fixtures)) {
    it(`${name}, open`, async () => {
      expect(await lookParity(fixture(LAB), fixture(DS), PARITY)).toBe('');
      await pressEscape();
    });
  }

  it('WithTabs, open', async () => {
    expect(await lookParity(labWithTabs, dsWithTabs, PARITY)).toBe('');
  });
});

describe('Public API', () => {
  it('has a lab story for every DS story, plus Confirm', () => {
    expect(Object.keys(LabStories).sort()).toEqual([...Object.keys(DsStories), 'Confirm'].sort());
  });

  it('exports these values (plus the lab-only ConfirmHost, L2-06)', () => {
    expect(Object.keys(LabIndex).sort()).toEqual([
      'ConfirmHost',
      'Dialog',
      'DialogBody',
      'DialogClose',
      'DialogContent',
      'DialogDescription',
      'DialogFooter',
      'DialogFooterControls',
      'DialogHeader',
      'DialogTitle',
      'DialogTrigger',
    ]);
    // DialogPositioner is gone (O6, #5).
    expect('DialogPositioner' in LabIndex).toBe(false);
    expect('DialogPositioner' in DsIndex).toBe(true);
  });

  it('pins the props (spec §3.2) and the removed DS ones', () => {
    type DsProps = DsDialogProps;
    type Kept =
      | 'children'
      | 'open'
      | 'modal'
      | 'overlay'
      | 'closeOnEscape'
      | 'width'
      | 'onExitComplete'
      | 'data-testid';
    type Pins = [
      Equals<
        keyof DialogProps,
        | Kept
        | 'defaultOpen'
        | 'onOpenChange'
        | 'closeOnInteractOutside'
        | 'id'
        | 'dismissible'
        | 'onDismissAttempt'
        | 'onActionError'
      >,
      Equals<Pick<DialogProps, Kept>, Pick<DsProps, Kept>>,
      Equals<DialogProps['defaultOpen'], boolean | undefined>,
      Equals<DialogProps['closeOnInteractOutside'], boolean | undefined>,
      Equals<DialogProps['id'], string | undefined>,
      Equals<
        Parameters<NonNullable<DialogProps['onOpenChange']>>,
        [boolean, DialogOpenChangeDetails]
      >,
      Equals<
        DialogOpenChangeReason,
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
      >,
      Equals<DialogOpenChangeDetails['reason'], DialogOpenChangeReason>,
      Equals<Extract<keyof DialogProps, 'closeOnOutsideClick' | 'minWidth' | 'maxWidth'>, never>,
      Equals<Extract<keyof DialogProps, 'kind' | 'onInteractOutside' | 'onEscapeKeyDown'>, never>,
      Equals<DialogTriggerProps['value'], string | undefined>,
      Equals<DialogTriggerProps['asChild'], boolean | undefined>,
      Equals<DialogContentProps['asChild'], boolean | undefined>,
      Equals<Extract<keyof DialogContentProps, 'id'>, never>,
      Equals<DialogCloseProps['asChild'], boolean | undefined>,
      Equals<DialogFooterControlsProps['placement'], 'left' | 'right' | null | undefined>,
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
    ];
    expect(pins.every(Boolean)).toBe(true);
    const body: DialogBodyProps = { className: 'x' };
    const header: DialogHeaderProps = { className: 'x' };
    const title: DialogTitleProps = { className: 'x' };
    const description: DialogDescriptionProps = { className: 'x' };
    const footer: DialogFooterProps = { className: 'x' };
    expect([body, header, title, description, footer]).toHaveLength(5);
    // A DS `(open: boolean) => void` handler still fits.
    const ds: NonNullable<DsProps['onOpenChange']> = () => undefined;
    const lab: DialogProps = { children: null, onOpenChange: ds };
    expect(lab.children).toBeNull();
    // closeOnOutsideClick → closeOnInteractOutside (#1), minWidth and maxWidth (#2), kind (#3),
    // onInteractOutside and onEscapeKeyDown (#4).
    const removed = [
      false satisfies HasKey<DialogProps, 'closeOnOutsideClick'>,
      false satisfies HasKey<DialogProps, 'minWidth'>,
      false satisfies HasKey<DialogProps, 'maxWidth'>,
      false satisfies HasKey<DialogProps, 'kind'>,
      false satisfies HasKey<DialogProps, 'onInteractOutside'>,
      false satisfies HasKey<DialogProps, 'onEscapeKeyDown'>,
    ];
    expect(removed.every(has => !has)).toBe(true);
  });
});
