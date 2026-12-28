import { type ComponentProps, type ReactNode, StrictMode, useState } from 'react';

import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';

import type { ActionDetails } from '../../../behaviors/core/action';
import { insideActiveTrap } from '../../../behaviors/focus-and-keys/focusTrap';
import { setAnnouncer } from '../../../behaviors/platform/announce';
import {
  holdExiting,
  insideExiting,
  pushLayer,
  topLayer,
} from '../../../behaviors/popups-and-layers/layers';
import { createController } from '../../../kernel/controller';
import { withSource } from '../../../kernel/source';
import type { ChangeDetails } from '../../../kernel/types';
import {
  type DialogApi,
  type DialogReason,
  dialog,
} from '../../../primitives/dialog/dialogPrimitive';
import { patternProblems } from '../../../testing';
import { keys, settle } from '../../../testing/input';
import { emulateAndroidBack, pressBack } from '../../../tests/androidBack';
import { defined, ofType } from '../../../tests/dom';
import { captureNameWarnings } from '../../../tests/nameWarnings';
import { Portal } from '../../Portal';
import * as MenuParts from '../menu/Menu';
import * as PopoverParts from '../popover/Popover';
import {
  Backdrop,
  Close,
  Content,
  Description,
  Positioner,
  Root,
  Title,
  Trigger,
  useDialogState,
} from './Dialog';

type FixtureProps = ComponentProps<typeof Root> & {
  body?: ReactNode;
  title?: boolean;
  description?: boolean;
  backdrop?: boolean;
  trigger?: boolean;
  testId?: string;
};

// The DS Dialog's shape, unstyled: a portaled backdrop and positioner, a header with a title and
// the close button, a body with two buttons, and a page around the trigger.
function Fixture({
  body,
  children,
  title = true,
  description = false,
  backdrop = true,
  trigger = true,
  testId = 'dialog',
  ...props
}: FixtureProps) {
  return (
    <>
      <button type='button'>before</button>
      <Root data-testid={testId} {...props}>
        {trigger && <Trigger>Open</Trigger>}
        <Portal>
          {backdrop && <Backdrop />}
          <Positioner>
            <Content>
              {title && <Title>Title</Title>}
              {description && <Description>About</Description>}
              <Close>Close</Close>
              <button type='button'>One</button>
              <button type='button'>Two</button>
              {body}
            </Content>
          </Positioner>
        </Portal>
        {children}
      </Root>
      <button type='button'>after</button>
    </>
  );
}

// A second dialog with its own trigger, for nesting inside the fixture's content.
function Inner(props: ComponentProps<typeof Root>) {
  return (
    <Root data-testid='d2' {...props}>
      <Trigger>Open inner</Trigger>
      <Portal>
        <Positioner>
          <Content aria-label='Inner'>
            <Close>Close inner</Close>
          </Content>
        </Positioner>
      </Portal>
    </Root>
  );
}

const byId = (id: string) => screen.queryByTestId(id);
const getById = (id: string) => screen.getByTestId(id);
// An exit animation on the closed parts (jsdom runs none; `whenExitEnds` reads the name).
const animateExit = (selector: string) => {
  const style = document.head.appendChild(document.createElement('style'));
  style.dataset.test = '';
  style.textContent = `${selector} { animation-name: out; }`;
};
afterEach(() => {
  for (const style of document.head.querySelectorAll('style[data-test]')) style.remove();
});
const content = (id = 'dialog') => byId(`${id}--content`);
const getContent = (id = 'dialog') => getById(`${id}--content`);
const button = (name: string) => screen.getByRole('button', { name, hidden: true });
const flush = () => act(settle);

function mouse(type: string, target: Element) {
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, composed: true, pointerType: 'mouse', button: 0 }),
  );
}
// A mouse press: the layers dismiss a frame after pointerdown, once the press moved focus.
async function press(target: Element) {
  mouse('pointerdown', target);
  if (target instanceof HTMLElement && target.matches('button')) target.focus();
  mouse('pointerup', target);
  fireEvent.click(target);
  await flush();
}
async function pressEscape() {
  await act(() => keys(document, ['Escape']));
}
async function open(id = 'dialog') {
  fireEvent.click(getById(`${id}--trigger`));
  await flush();
}

const pageClean = () => {
  expect(document.querySelectorAll('[inert]')).toHaveLength(0);
  expect(document.documentElement.style.overflow).toBe('');
  expect(document.body.style.overflow).toBe('');
  expect(document.documentElement.style.getPropertyValue('--scrollbar-width')).toBe('');
  expect(insideActiveTrap(document.body)).toBe(false);
  expect(topLayer()).toBeUndefined();
};

describe('dialog primitive: ARIA', () => {
  it('trigger, content and the parts, open and closed', async () => {
    render(<Fixture description />);
    const trigger = getById('dialog--trigger');
    expect(trigger).toHaveAttribute('type', 'button');
    expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveAttribute('data-state', 'closed');
    expect(trigger).not.toHaveAttribute('aria-controls');
    expect(content()).toBe(null);
    await open();
    const el = getContent();
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(trigger).toHaveAttribute('aria-controls', el.id);
    expect(el).toHaveAttribute('role', 'dialog');
    expect(el).toHaveAttribute('aria-modal', 'true');
    expect(el).toHaveAttribute('tabindex', '-1');
    expect(el).toHaveAttribute('data-state', 'open');
    expect(el).toHaveAttribute('data-slot', 'dialog-content');
    expect(el).toHaveAttribute('aria-labelledby', getById('dialog--title').id);
    expect(el).toHaveAttribute('aria-describedby', getById('dialog--description').id);
    expect(byId('dialog--close')).toHaveAttribute('type', 'button');
    expect(byId('dialog--backdrop')).toHaveAttribute('data-state', 'open');
    expect(el).not.toHaveAttribute('data-scope');
    expect(el).not.toHaveAttribute('data-part');
  });

  // Ours (R288a): Ark keeps the reference while any part of the kind is mounted.
  it('keeps aria-describedby while a second description stays after the first unmounts', () => {
    const more = <Description>More</Description>;
    const { rerender } = render(<Fixture description body={more} defaultOpen />);
    rerender(<Fixture body={more} defaultOpen />);
    expect(content()).toHaveAttribute('aria-describedby', getById('dialog--description').id);
  });

  it('aria-labelledby only while a title part is bound', async () => {
    const warnings = captureNameWarnings();
    const { rerender } = render(<Fixture title={false} defaultOpen />);
    expect(content()).not.toHaveAttribute('aria-labelledby');
    expect(content()).not.toHaveAttribute('aria-describedby');
    expect(await warnings()).toEqual([
      '[behaviors] dialog.content has no accessible name. Add text, aria-label or aria-labelledby. (WDS-B010)',
    ]);
    rerender(<Fixture defaultOpen />);
    expect(content()).toHaveAttribute('aria-labelledby', getById('dialog--title').id);
    rerender(<Fixture title={false} defaultOpen />);
    expect(content()).not.toHaveAttribute('aria-labelledby');
  });

  it('role alertdialog; non-modal content gets aria-modal=false and pointer-events', async () => {
    const { rerender } = render(<Fixture defaultOpen role='alertdialog' />);
    expect(content()).toHaveAttribute('role', 'alertdialog');
    rerender(<Fixture defaultOpen modal={false} />);
    expect(content()).toHaveAttribute('aria-modal', 'false');
    expect(getContent().style.pointerEvents).toBe('auto');
    expect(getById('dialog--positioner').style.pointerEvents).toBe('none');
    rerender(<Fixture defaultOpen />);
    expect(getContent().style.pointerEvents).toBe('');
    expect(getById('dialog--positioner').style.pointerEvents).toBe('');
  });
});

describe('dialog primitive: focus', () => {
  it('initial focus one frame after open: the first tabbable', async () => {
    render(<Fixture />);
    fireEvent.click(getById('dialog--trigger'));
    expect(document.activeElement).not.toBe(button('Close'));
    await flush();
    expect(document.activeElement).toBe(button('Close'));
  });

  it('initial focus: [autofocus] first, then the content when nothing is tabbable', async () => {
    const { unmount } = render(
      <Fixture
        body={
          <button type='button' data-autofocus>
            Auto
          </button>
        }
      />,
    );
    await open();
    expect(document.activeElement).toBe(button('Auto'));
    unmount();
    render(
      <Root data-testid='bare' defaultOpen>
        <Positioner>
          <Content aria-label='Bare'>Text only</Content>
        </Positioner>
      </Root>,
    );
    await flush();
    expect(document.activeElement).toBe(content('bare'));
  });

  it('modal: Tab and Shift+Tab wrap', async () => {
    render(<Fixture />);
    await open();
    await act(() => keys(document, ['Shift+Tab']));
    expect(document.activeElement).toBe(button('Two'));
    await act(() => keys(document, ['Tab']));
    expect(document.activeElement).toBe(button('Close'));
  });

  it('non-modal: Tab leaves', async () => {
    render(<Fixture modal={false} closeOnOutsidePress={false} />);
    await open();
    expect(document.activeElement).toBe(button('Close'));
    await act(() => keys(document, ['Shift+Tab']));
    expect(getContent().contains(document.activeElement)).toBe(false);
  });
});

describe('dialog primitive: dismissal', () => {
  it('Escape closes with escape; outside press with outside-press', async () => {
    const onOpenChange = rs.fn();
    render(<Fixture onOpenChange={onOpenChange} />);
    await open();
    await pressEscape();
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'escape-key' }),
    );
    expect(content()).toBe(null);
    await open();
    await press(getById('dialog--backdrop'));
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'outside-press' }),
    );
    expect(content()).toBe(null);
  });

  it('closeOnEscape=false keeps it open, takes the key, and a parent popover under it stays open', async () => {
    const onPopover = rs.fn();
    render(
      <PopoverParts.Root defaultOpen onOpenChange={onPopover}>
        <PopoverParts.Positioner>
          <PopoverParts.Content aria-label='Pop'>
            <Fixture closeOnEscape={false} />
          </PopoverParts.Content>
        </PopoverParts.Positioner>
      </PopoverParts.Root>,
    );
    await open();
    await pressEscape();
    expect(content()).not.toBe(null);
    expect(onPopover).not.toHaveBeenCalled();
  });

  it('closeOnOutsidePress=false keeps it open', async () => {
    render(<Fixture closeOnOutsidePress={false} />);
    await open();
    await press(getById('dialog--backdrop'));
    expect(content()).not.toBe(null);
  });

  it('a press on the close part closes with close-press and does not bubble', async () => {
    const onOpenChange = rs.fn();
    const onClick = rs.fn();
    render(
      // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- an ancestor's click handler, which the case checks the press never reaches
      <div onClick={onClick}>
        <Fixture onOpenChange={onOpenChange} />
      </div>,
    );
    await open();
    onClick.mockClear();
    fireEvent.click(getById('dialog--close'));
    await flush();
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'close-press' }),
    );
    expect(onClick).not.toHaveBeenCalled();
  });

  it('modal: a focus move to the page is pulled back, not a close', async () => {
    const onOpenChange = rs.fn();
    render(<Fixture onOpenChange={onOpenChange} />);
    await open();
    onOpenChange.mockClear();
    // The page is inert: a programmatic focus there does not land, or is pulled back.
    act(() => button('before').focus());
    await flush();
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(getContent().contains(document.activeElement)).toBe(true);
  });

  it('non-modal: focus-outside closes with focus-out', async () => {
    const onOpenChange = rs.fn();
    render(<Fixture modal={false} onOpenChange={onOpenChange} />);
    await open();
    act(() => button('after').focus());
    await flush();
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'focus-out' }),
    );
  });
});

describe('dialog primitive: freeze', () => {
  it('one frame after open: the page is inert and the scroll is locked; released after close', async () => {
    render(<Fixture />);
    fireEvent.click(getById('dialog--trigger'));
    expect(button('before')).not.toHaveAttribute('inert');
    await flush();
    expect(button('before').closest('[inert]')).not.toBe(null);
    expect(getContent().closest('[inert]')).toBe(null);
    expect(getById('dialog--backdrop').closest('[inert]')).toBe(null);
    expect(document.documentElement.style.overflow).toBe('hidden');
    await pressEscape();
    pageClean();
  });

  it('a modal keeps an inert the page writes while it is open', async () => {
    render(<Fixture />);
    await open();
    const outside = ofType(button('before').closest('[inert]'), HTMLElement, 'the inert parent');
    outside.setAttribute('inert', '');
    await pressEscape();
    expect(outside.hasAttribute('inert')).toBe(true);
    outside.removeAttribute('inert');
  });

  it('nested D2: both freezes hold until both close', async () => {
    render(<Fixture body={<Inner />} />);
    await open();
    await open('d2');
    expect(getContent().closest('[inert]')).not.toBe(null);
    expect(getContent('d2').closest('[inert]')).toBe(null);
    await pressEscape();
    expect(content('d2')).toBe(null);
    expect(getContent().closest('[inert]')).toBe(null);
    expect(button('before').closest('[inert]')).not.toBe(null);
    expect(document.documentElement.style.overflow).toBe('hidden');
    await pressEscape();
    pageClean();
  });

  it('a popover opened inside D1 after the freeze is not inert and can be pressed', async () => {
    const onPick = rs.fn();
    render(
      <Fixture
        body={
          <PopoverParts.Root>
            <PopoverParts.Trigger>Pop</PopoverParts.Trigger>
            <Portal>
              <PopoverParts.Positioner>
                <PopoverParts.Content aria-label='Pop'>
                  <button type='button' onClick={onPick}>
                    Pick
                  </button>
                </PopoverParts.Content>
              </PopoverParts.Positioner>
            </Portal>
          </PopoverParts.Root>
        }
      />,
    );
    await open();
    fireEvent.click(button('Pop'));
    await flush();
    const pick = button('Pick');
    expect(pick.closest('[inert]')).toBe(null);
    await press(pick);
    expect(onPick).toHaveBeenCalled();
    expect(content()).not.toBe(null);
  });

  it('a Dialog and a nested Popover both defaultOpen: the popover is its logical child', async () => {
    const onPopover = rs.fn();
    const onDialog = rs.fn();
    render(
      <Fixture
        defaultOpen
        onOpenChange={onDialog}
        body={
          // The dialog's initial focus moves into D1, outside the popover: kept open, the popover
          // shows the nesting alone.
          <PopoverParts.Root defaultOpen onOpenChange={onPopover} closeOnOutsidePress={false}>
            <Portal>
              <PopoverParts.Positioner>
                <PopoverParts.Content aria-label='Pop'>
                  <button type='button'>Pick</button>
                </PopoverParts.Content>
              </PopoverParts.Positioner>
            </Portal>
          </PopoverParts.Root>
        }
      />,
    );
    await flush();
    expect(button('Pick').closest('[inert]')).toBe(null);
    await press(button('Pick'));
    expect(onDialog).not.toHaveBeenCalled();
    await pressEscape();
    expect(onPopover).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: 'escape-key' }),
    );
    expect(onDialog).not.toHaveBeenCalled();
    expect(content()).not.toBe(null);
  });

  it('open and close within one frame leaves nothing behind', async () => {
    const { rerender } = render(<Fixture open={false} />);
    rerender(<Fixture open />);
    rerender(<Fixture open={false} />);
    await flush();
    pageClean();
  });

  it('StrictMode: opens, traps, and leaves no trap, inert or lock after close', async () => {
    render(
      <StrictMode>
        <Fixture />
      </StrictMode>,
    );
    await open();
    expect(document.activeElement).toBe(button('Close'));
    expect(insideActiveTrap(button('Close'))).toBe(true);
    expect(button('before').closest('[inert]')).not.toBe(null);
    await act(() => keys(document, ['Shift+Tab']));
    expect(document.activeElement).toBe(button('Two'));
    await pressEscape();
    pageClean();
    expect(document.activeElement).toBe(byId('dialog--trigger'));
  });
});

describe('dialog primitive: cascade', () => {
  it('closing D1 closes its logical child D2 with parent-close', async () => {
    const onD2 = rs.fn();
    render(<Fixture body={<Inner onOpenChange={onD2} />} />);
    await open();
    await open('d2');
    fireEvent.click(getById('dialog--close'));
    await flush();
    expect(onD2).toHaveBeenCalledWith(false, expect.objectContaining({ reason: 'parent-close' }));
    pageClean();
  });

  it('a Dialog rendered beside the Content inside the Root is not a child (Drawer.test.tsx:444)', async () => {
    const onSibling = rs.fn();
    function Flow() {
      const [step, setStep] = useState<'create' | 'continue'>('create');
      const onContinue = () => setStep('continue');
      return (
        <Root data-testid='first' open={step === 'create'}>
          <Positioner>
            <Content aria-label='First'>
              <button type='button' onClick={onContinue}>
                Continue
              </button>
            </Content>
          </Positioner>
          {step === 'continue' && (
            <Root data-testid='sibling' open onOpenChange={onSibling}>
              <Positioner>
                <Content aria-label='Sibling'>Sibling body</Content>
              </Positioner>
            </Root>
          )}
        </Root>
      );
    }
    render(<Flow />);
    await flush();
    await press(button('Continue'));
    await flush();
    expect(onSibling).not.toHaveBeenCalledWith(false, expect.anything());
    expect(screen.getByText('Sibling body')).toBeInTheDocument();
  });

  it('D1 closing in the same commit as a sibling D3 opening leaves D3 open (Drawer.test.tsx:389)', async () => {
    const onD3 = rs.fn();
    function Flow() {
      const [first, setFirst] = useState(true);
      const [next, setNext] = useState(false);
      const onContinue = () => {
        setFirst(false);
        setNext(true);
      };
      const onNext = (value: boolean) => {
        onD3(value);
        setNext(value);
      };
      return (
        <>
          <Root data-testid='first' open={first} onOpenChange={setFirst}>
            <Positioner>
              <Content aria-label='First'>
                <button type='button' onClick={onContinue}>
                  Continue
                </button>
              </Content>
            </Positioner>
          </Root>
          {next && (
            <Root data-testid='d3' open onOpenChange={onNext}>
              <Positioner>
                <Content aria-label='Third'>D3 body</Content>
              </Positioner>
            </Root>
          )}
        </>
      );
    }
    render(<Flow />);
    await flush();
    await press(button('Continue'));
    await flush();
    expect(onD3).not.toHaveBeenCalledWith(false);
    expect(screen.getByText('D3 body')).toBeInTheDocument();
  });

  it('a popover inside D1, closing D1: focus lands on the D1 trigger', async () => {
    render(
      <Fixture
        body={
          <PopoverParts.Root>
            <PopoverParts.Trigger>Pop</PopoverParts.Trigger>
            <Portal>
              <PopoverParts.Positioner>
                <PopoverParts.Content aria-label='Pop'>
                  <button type='button'>Pick</button>
                </PopoverParts.Content>
              </PopoverParts.Positioner>
            </Portal>
          </PopoverParts.Root>
        }
      />,
    );
    await open();
    fireEvent.click(button('Pop'));
    await flush();
    expect(document.activeElement).toBe(button('Pick'));
    // A press on the page: outside both, D1 closes and the popover with it.
    await press(document.body);
    expect(content()).toBe(null);
    expect(document.activeElement).toBe(byId('dialog--trigger'));
  });
});

describe('dialog primitive: return focus', () => {
  it('to the trigger after Escape, the close part and an outside press', async () => {
    render(<Fixture />);
    await open();
    await pressEscape();
    expect(document.activeElement).toBe(byId('dialog--trigger'));
    await open();
    fireEvent.click(getById('dialog--close'));
    await flush();
    expect(document.activeElement).toBe(byId('dialog--trigger'));
    await open();
    await press(getById('dialog--backdrop'));
    expect(document.activeElement).toBe(byId('dialog--trigger'));
  });

  it('to finalFocus when given', async () => {
    render(<Fixture finalFocus={() => screen.getByRole('button', { name: 'after' })} />);
    await open();
    await pressEscape();
    expect(document.activeElement).toBe(button('after'));
  });

  it('with no trigger (controlled): to the element focused when the trap activated', async () => {
    function Flow() {
      const [isOpen, setOpen] = useState(false);
      const onOpen = () => setOpen(true);
      return (
        <>
          <button type='button' onClick={onOpen}>
            Launch
          </button>
          <Fixture trigger={false} open={isOpen} onOpenChange={setOpen} />
        </>
      );
    }
    render(<Flow />);
    const launch = button('Launch');
    act(() => launch.focus());
    fireEvent.click(launch);
    await flush();
    expect(document.activeElement).toBe(button('Close'));
    await pressEscape();
    expect(document.activeElement).toBe(launch);
  });

  it('a menu item opens a controlled Dialog: focus returns to the menu trigger', async () => {
    function Flow() {
      const [isOpen, setOpen] = useState(false);
      const onSelect = () => setOpen(true);
      return (
        <>
          <MenuParts.Root onSelect={onSelect}>
            <MenuParts.Trigger>Actions</MenuParts.Trigger>
            <Portal>
              <MenuParts.Positioner>
                <MenuParts.Content>
                  <MenuParts.Item value='edit'>Edit</MenuParts.Item>
                </MenuParts.Content>
              </MenuParts.Positioner>
            </Portal>
          </MenuParts.Root>
          <Fixture trigger={false} open={isOpen} onOpenChange={setOpen} />
        </>
      );
    }
    render(<Flow />);
    const menuTrigger = button('Actions');
    act(() => menuTrigger.focus());
    await act(() => keys(document, ['Enter']));
    await act(() => keys(document, ['Enter']));
    await flush();
    expect(content()).not.toBe(null);
    expect(document.activeElement).toBe(button('Close'));
    await pressEscape();
    expect(document.activeElement).toBe(menuTrigger);
  });

  it('not when focus moved to another open layer: focus in an open popover stays', async () => {
    render(
      <>
        <PopoverParts.Root defaultOpen>
          <Portal>
            <PopoverParts.Positioner>
              <PopoverParts.Content aria-label='Pop'>
                <button type='button'>Pick</button>
              </PopoverParts.Content>
            </PopoverParts.Positioner>
          </Portal>
        </PopoverParts.Root>
        <Fixture />
      </>,
    );
    await open();
    // Escape closes the dialog (the top layer); the user moves on to the popover at once.
    await act(async () => {
      document.activeElement?.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
      );
      button('Pick').focus();
    });
    await flush();
    expect(content()).toBe(null);
    expect(document.activeElement).toBe(button('Pick'));
  });

  it('focusVisible only after a keyboard close', async () => {
    render(<Fixture />);
    const trigger = getById('dialog--trigger');
    const focus = rs.spyOn(trigger, 'focus');
    await open();
    await pressEscape();
    expect(focus).toHaveBeenLastCalledWith({ preventScroll: true, focusVisible: true });
    await open();
    await press(getById('dialog--backdrop'));
    expect(focus).toHaveBeenLastCalledWith({ preventScroll: true, focusVisible: false });
  });

  it('a non-modal dialog closed by a page press does not focus the trigger', async () => {
    render(<Fixture modal={false} />);
    await open();
    await press(screen.getByText('One').ownerDocument.body);
    expect(content()).toBe(null);
    expect(document.activeElement).not.toBe(byId('dialog--trigger'));
  });
});

describe('dialog primitive: focus outside (Drawer.test.tsx:507-576)', () => {
  it('modal: stays open on a programmatic focus-out', async () => {
    const onOpenChange = rs.fn();
    render(<Fixture defaultOpen onOpenChange={onOpenChange} />);
    await flush();
    act(() => button('before').focus());
    await flush();
    expect(onOpenChange).not.toHaveBeenCalledWith(false, expect.anything());
  });

  it('non-modal: closes on it', async () => {
    const onOpenChange = rs.fn();
    render(<Fixture defaultOpen modal={false} onOpenChange={onOpenChange} />);
    await flush();
    act(() => button('before').focus());
    await flush();
    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
  });

  it('non-modal: stays open when focus lands inside another dialog content in its exit', async () => {
    const onOpenChange = rs.fn();
    const leaving = document.body.appendChild(document.createElement('div'));
    const leave = leaving.appendChild(document.createElement('button'));
    const release = holdExiting(leaving);
    render(<Fixture defaultOpen modal={false} onOpenChange={onOpenChange} />);
    await flush();
    act(() => leave.focus());
    await flush();
    expect(onOpenChange).not.toHaveBeenCalledWith(false, expect.anything());
    release();
  });

  it('a closing dialog holds its content as exiting until the exit ends', async () => {
    animateExit('[data-testid="dialog--content"][data-state="closed"]');
    render(<Fixture />);
    await open();
    await pressEscape();
    const leaving = getContent();
    expect(leaving).toHaveAttribute('data-state', 'closed');
    expect(insideExiting(button('One'))).toBe(true);
    fireEvent.animationEnd(leaving);
    await flush();
    expect(content()).toBe(null);
    expect(insideExiting(leaving)).toBe(false);
  });
});

// DS `Drawer.test.tsx:579-748`, `useNonModalFocusReturn`, ported to the kernel bind.
describe('dialog primitive: non-modal focus return', () => {
  function NonModal({
    modal = false,
    closeOnOutsidePress,
  }: {
    modal?: boolean;
    closeOnOutsidePress?: boolean;
  }) {
    const [isOpen, setOpen] = useState(false);
    const onOpen = () => setOpen(true);
    return (
      <>
        <button type='button' onClick={onOpen}>
          Open
        </button>
        <button type='button' onClick={onOpen}>
          Open another
        </button>
        <button type='button'>Elsewhere</button>
        <p>Page text</p>
        <Root
          data-testid='drawer'
          open={isOpen}
          onOpenChange={setOpen}
          modal={modal}
          closeOnOutsidePress={closeOnOutsidePress}
        >
          <Positioner>
            <Content>
              <Title>Title</Title>
              <Close>Close</Close>
              Body
            </Content>
          </Positioner>
        </Root>
      </>
    );
  }
  const body = () => screen.queryByTestId('drawer--content');
  async function openFrom(name = 'Open') {
    await press(button(name));
    await flush();
    act(() => button('Close').focus());
  }

  it(':621 returns focus to the element that opened it, without scrolling', async () => {
    render(<NonModal />);
    const opener = button('Open');
    const focus = rs.spyOn(opener, 'focus');
    await openFrom();
    await pressEscape();
    expect(body()).toBe(null);
    expect(document.activeElement).toBe(opener);
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it(':637 leaves focus where the user moved it', async () => {
    render(<NonModal />);
    await openFrom();
    const elsewhere = button('Elsewhere');
    act(() => elsewhere.focus());
    await flush();
    expect(body()).toBe(null);
    expect(document.activeElement).toBe(elsewhere);
  });

  it(':650 does not return focus after a click on the page', async () => {
    render(<NonModal />);
    await openFrom();
    await press(screen.getByText('Page text'));
    expect(body()).toBe(null);
    expect(document.activeElement).not.toBe(button('Open'));
  });

  it(':662 returns focus to the page element that last retargeted it', async () => {
    render(<NonModal closeOnOutsidePress={false} />);
    await openFrom();
    await press(button('Open another'));
    act(() => button('Close').focus());
    await pressEscape();
    expect(body()).toBe(null);
    expect(document.activeElement).toBe(button('Open another'));
  });

  it(':677 returns focus to the trigger when a press did not focus it', async () => {
    render(
      <Root data-testid='drawer' modal={false}>
        <Trigger>Open</Trigger>
        <Positioner>
          <Content aria-label='Drawer'>
            <Close>Close</Close>
            Body
          </Content>
        </Positioner>
      </Root>,
    );
    fireEvent.click(getById('drawer--trigger'));
    await flush();
    act(() => button('Close').focus());
    await pressEscape();
    expect(byId('drawer--content')).toBe(null);
    expect(document.activeElement).toBe(byId('drawer--trigger'));
  });

  it(':704 leaves focus in another open drawer when this one closes', async () => {
    function Beside({ isOpen }: { isOpen: boolean }) {
      return (
        <>
          <button type='button'>Open</button>
          <Root data-testid='a' open modal={false}>
            <Positioner>
              <Content aria-label='A'>
                <input aria-label='Name' />
              </Content>
            </Positioner>
          </Root>
          <Root data-testid='b' open={isOpen} modal={false}>
            <Positioner>
              <Content aria-label='B'>Body</Content>
            </Positioner>
          </Root>
        </>
      );
    }
    const { rerender } = render(<Beside isOpen={false} />);
    await flush();
    act(() => button('Open').focus());
    rerender(<Beside isOpen />);
    await flush();
    const input = screen.getByRole('textbox', { name: 'Name' });
    act(() => input.focus());
    rerender(<Beside isOpen={false} />);
    await flush();
    expect(document.activeElement).toBe(input);
  });

  it(':737 a modal change keeps it open with focus inside', async () => {
    const { rerender } = render(<NonModal />);
    await openFrom();
    rerender(<NonModal modal />);
    await flush();
    expect(body()).not.toBe(null);
    expect(document.activeElement).toBe(button('Close'));
  });

  let api: { setOpen(open: boolean): boolean } | undefined;
  function Grab() {
    // oxlint-disable-next-line react/globals -- the probe hands the hook's value to the test
    api = useDialogState((_state, dialogApi) => dialogApi);
    return null;
  }

  it('closed and reopened in one task: the stale return leaves focus in the reopened dialog', async () => {
    render(
      <Fixture modal={false}>
        <Grab />
      </Fixture>,
    );
    act(() => {
      api?.setOpen(true);
    });
    await flush();
    act(() => button('Two').focus());
    act(() => {
      api?.setOpen(false);
      api?.setOpen(true);
    });
    await flush();
    expect(document.activeElement).toBe(button('Two'));
  });

  it('focus left in another dialog content in its exit counts as lost and returns', async () => {
    const leaving = document.body.appendChild(document.createElement('div'));
    const leave = leaving.appendChild(document.createElement('button'));
    const other = pushLayer({ preset: 'dialog', element: leaving, onDismiss: () => undefined });
    render(
      <Fixture modal={false} closeOnOutsidePress={false}>
        <Grab />
      </Fixture>,
    );
    const opener = button('before');
    act(() => opener.focus());
    act(() => {
      api?.setOpen(true);
    });
    await flush();
    act(() => leave.focus());
    const release = holdExiting(leaving);
    other.remove();
    act(() => {
      api?.setOpen(false);
    });
    await flush();
    expect(document.activeElement).toBe(opener);
    release();
    leaving.remove();
  });
});

describe('dialog primitive: details', () => {
  const cancels =
    (reason: DialogReason) => (_open: boolean, details: ChangeDetails<DialogReason>) => {
      if (details.reason === reason) details.cancel();
    };

  it.each(['escape-key', 'outside-press', 'close-press', 'trigger-press'] as const)(
    'a canceled %s keeps the state (uncontrolled)',
    async reason => {
      render(<Fixture onOpenChange={cancels(reason)} defaultOpen={reason !== 'trigger-press'} />);
      await flush();
      if (reason === 'escape-key') await pressEscape();
      if (reason === 'outside-press') await press(getById('dialog--backdrop'));
      if (reason === 'close-press') fireEvent.click(getById('dialog--close'));
      if (reason === 'trigger-press') fireEvent.click(getById('dialog--trigger'));
      await flush();
      expect(content() !== null).toBe(reason !== 'trigger-press');
    },
  );

  it('a canceled focus-outside and parent-close keep it open', async () => {
    const onD2 = rs.fn(cancels('parent-close'));
    render(
      <Fixture
        modal={false}
        onOpenChange={cancels('focus-out')}
        body={<Inner onOpenChange={onD2} />}
      />,
    );
    await open();
    act(() => button('after').focus());
    await flush();
    expect(content()).not.toBe(null);
    await open('d2');
    // D1 stays mounted through its exit, so D2 (its React child) can show it stayed open.
    animateExit('[data-testid="dialog--content"][data-state="closed"]');
    fireEvent.click(getById('dialog--close'));
    await flush();
    expect(onD2).toHaveBeenCalledWith(false, expect.objectContaining({ reason: 'parent-close' }));
    expect(content('d2')).toHaveAttribute('data-state', 'open');
  });

  it('controlled open stays until the parent changes it', async () => {
    const onOpenChange = rs.fn();
    const { rerender } = render(<Fixture open onOpenChange={onOpenChange} />);
    await flush();
    await pressEscape();
    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: 'escape-key' }),
    );
    expect(content()).not.toBe(null);
    rerender(<Fixture open={false} onOpenChange={onOpenChange} />);
    await flush();
    expect(content()).toBe(null);
  });

  it('setOpen takes the shortcut and item-press reasons', async () => {
    const onOpenChange = rs.fn();
    let api: { setOpen(open: boolean, reason?: DialogReason): boolean } | undefined;
    function Grab() {
      // oxlint-disable-next-line react/globals -- the probe hands the hook's value to the test
      api = useDialogState((_state, dialogApi) => dialogApi);
      return null;
    }
    render(
      <Fixture onOpenChange={onOpenChange}>
        <Grab />
      </Fixture>,
    );
    act(() => {
      api?.setOpen(true, 'shortcut');
    });
    await flush();
    expect(onOpenChange).toHaveBeenLastCalledWith(
      true,
      expect.objectContaining({ reason: 'shortcut' }),
    );
    act(() => {
      api?.setOpen(false, 'item-press');
    });
    await flush();
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'item-press' }),
    );
    expect(dialog.name).toBe('dialog');
  });
});

describe('dialog primitive: exit', () => {
  it('content and backdrop stay until their own animationend; the positioner keeps the index and drops pointer events', async () => {
    animateExit(
      '[data-testid="dialog--content"][data-state="closed"], [data-testid="dialog--backdrop"][data-state="closed"]',
    );
    render(<Fixture />);
    await open();
    const index = getById('dialog--positioner').style.getPropertyValue('--layer-index');
    expect(index).toBe('0');
    expect(getById('dialog--backdrop').style.getPropertyValue('--layer-index')).toBe('0');
    await pressEscape();
    expect(content()).toHaveAttribute('data-state', 'closed');
    expect(byId('dialog--backdrop')).toHaveAttribute('data-state', 'closed');
    expect(getById('dialog--positioner').style.pointerEvents).toBe('none');
    expect(getById('dialog--positioner').style.getPropertyValue('--layer-index')).toBe(index);
    expect(getById('dialog--backdrop').style.getPropertyValue('--layer-index')).toBe(index);
    fireEvent.animationEnd(getById('dialog--backdrop'));
    await flush();
    expect(byId('dialog--backdrop')).toBe(null);
    expect(content()).not.toBe(null);
    fireEvent.animationEnd(getContent());
    await flush();
    expect(content()).toBe(null);
    expect(byId('dialog--positioner')).toBe(null);
  });

  it('a backdrop mounted after open gets the index', async () => {
    const { rerender } = render(<Fixture backdrop={false} defaultOpen />);
    await flush();
    rerender(<Fixture defaultOpen />);
    expect(getById('dialog--backdrop').style.getPropertyValue('--layer-index')).toBe('0');
  });

  it('no animation: unmounts at once', async () => {
    render(<Fixture />);
    await open();
    await pressEscape();
    expect(content()).toBe(null);
    expect(byId('dialog--backdrop')).toBe(null);
  });
});

describe('dialog primitive: pattern', () => {
  it("checkPattern(content, 'dialog') gives 0 problems", async () => {
    const { container } = render(<Fixture />);
    await open();
    expect(await patternProblems(container, 'dialog')).toEqual([]);
  });
});

// B19 probes (R294): one case per UI SDK 64223f12 dialog fix, titled by its commit subject.
// 29306333 (the other Close parts are disabled while a close action runs) is in "actions" below.
describe('UI SDK 64223f12 dialog fixes', () => {
  // 9dca5e21, from packages/core/test/create-popup.test.ts; jsdom hits no elements, so the backdrop
  // must let pointers through. Skipped by R288: the DS backdrop (Zag's has no `pointer-events`)
  // takes every press until its exit ends, however the dialog closed.
  it.skip('let presses through a dialog closing without a backdrop press', async () => {
    animateExit('[data-state="closed"]');
    render(<Fixture />);
    await open();
    await pressEscape();
    const backdrop = getById('dialog--backdrop');
    expect(backdrop).toHaveAttribute('data-state', 'closed');
    expect(getComputedStyle(backdrop).pointerEvents).toBe('none');
  });

  // 57240688, from tests/specs/dialog.spec.ts. `--layer-index` is what the z-index is made of.
  it('show a nested popup above one shown in the same commit', async () => {
    render(<Fixture defaultOpen body={<Inner defaultOpen />} />);
    await flush();
    const index = (id: string) => getContent(id).style.getPropertyValue('--layer-index');
    expect([index('dialog'), index('d2')]).toEqual(['0', '1']);
    expect(document.activeElement).toBe(button('Close inner'));
    await pressEscape();
    expect(content('d2')).toBe(null);
    expect(content()).not.toBe(null);
  });

  // 08e15380, from tests/specs/dialog.spec.ts.
  it('follow a set initialFocus when touch opens a popup', async () => {
    render(<Fixture initialFocus={() => button('Two')} />);
    const trigger = getById('dialog--trigger');
    const touch = { pointerType: 'touch' };
    fireEvent.pointerDown(trigger, touch);
    fireEvent.pointerUp(trigger, touch);
    fireEvent.click(trigger, touch);
    await flush();
    expect(document.activeElement).toBe(button('Two'));
  });

  // af0d8464, from packages/core/test/dialog-select-initial-text.test.ts. Only the modal dialog,
  // as Zag's focus trap does: a DS popover or non-modal drawer leaves the caret alone.
  it("select a filled text field's text when a popup focuses it", async () => {
    render(
      <Fixture
        initialFocus={() => screen.getByRole('textbox')}
        body={<input aria-label='Name' defaultValue='Spam filter' />}
      />,
    );
    await open();
    const input = ofType(screen.getByRole('textbox'), HTMLInputElement);
    expect(document.activeElement).toBe(input);
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 11]);
  });

  // 07fc806f, from the same file. Skipped by R288: Zag's trap selects whatever `aria-expanded` says.
  it.skip("keep a sheet combobox's typed text unselected when its popup focuses it", async () => {
    render(
      <Fixture
        initialFocus={() => screen.getByRole('combobox')}
        body={
          // oxlint-disable-next-line jsx-a11y/role-has-required-aria-props -- a bare combobox: the case needs only its aria-expanded, no popup
          <input role='combobox' aria-expanded='true' aria-label='City' defaultValue='den' />
        }
      />,
    );
    await open();
    const input = ofType(screen.getByRole('combobox'), HTMLInputElement);
    expect(document.activeElement).toBe(input);
    expect(input.selectionStart).toBe(input.selectionEnd);
  });

  // cfd026e5, from packages/core/test/popup-in-form.test.ts.
  it('say why a dialog inside a form warns', () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    try {
      render(
        <form>
          <Root defaultOpen>
            <Trigger>Edit</Trigger>
            <Positioner>
              <Content>
                <Title>Edit</Title>
                <input aria-label='Name' />
              </Content>
            </Positioner>
          </Root>
        </form>,
      );
      const message = warn.mock.calls.map(call => String(call[0])).join('\n');
      expect(message).toContain('its fields belong to that form');
      expect(message).not.toContain('nests forms');
    } finally {
      warn.mockRestore();
    }
  });
});

// From UI SDK 64223f12 `packages/core/test/dialog.test.ts` ("actions") and `action-source.test.ts`.
describe('dialog primitive: actions', () => {
  // An action that records its press's source and waits until a test settles it.
  function waiting() {
    const settles: { finish: () => void; fail: (error: unknown) => void }[] = [];
    const action = rs.fn(
      (_event: Event, _details: ActionDetails) =>
        new Promise<void>((finish, fail) => settles.push({ finish, fail })),
    );
    return {
      action,
      finish: (at = 0) => act(async () => defined(settles[at], 'the press').finish()),
      fail: (error: unknown, at = 0) =>
        act(async () => defined(settles[at], 'the press').fail(error)),
    };
  }
  const silence = () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    return () => warn.mockRestore();
  };
  const save = () => screen.getByTestId('save');
  const Save = ({ action }: { action: (event: Event, details: ActionDetails) => unknown }) => (
    <Close data-testid='save' value='saved' action={action}>
      Save
    </Close>
  );

  it("a Close part with an action closes once it resolves, with the press's source", async () => {
    const { action, finish } = waiting();
    const onOpenChange = rs.fn();
    render(<Fixture defaultOpen onOpenChange={onOpenChange} body={<Save action={action} />} />);
    const before = save().outerHTML;
    act(() => withSource('agent', () => save().click()));
    expect(defined(action.mock.calls[0], 'the call')[1]).toEqual({ source: 'agent' });
    expect(save()).toHaveAttribute('aria-busy', 'true');
    expect(save()).toHaveAttribute('data-pending', '');
    expect(onOpenChange).not.toHaveBeenCalled();
    const kept = save();
    await finish();
    expect(onOpenChange.mock.calls).toEqual([
      [
        false,
        expect.objectContaining({
          reason: 'close-press',
          source: 'agent',
          event: undefined,
          returnValue: 'saved',
        }),
      ],
    ]);
    expect(content()).toBe(null);
    expect(kept.outerHTML).toBe(before);
  });

  it('a rejected one keeps the dialog open', async () => {
    const restore = silence();
    const { action, fail } = waiting();
    const onActionError = rs.fn();
    render(<Fixture defaultOpen onActionError={onActionError} body={<Save action={action} />} />);
    fireEvent.click(save());
    await fail('offline');
    expect(content()).not.toBe(null);
    expect(onActionError.mock.calls).toEqual([['offline']]);
    expect(save()).not.toHaveAttribute('data-pending');
    expect(save()).not.toHaveAttribute('aria-busy');
    expect(save()).not.toHaveAttribute('aria-disabled');
    // The next press runs it again.
    fireEvent.click(save());
    expect(action).toHaveBeenCalledTimes(2);
    restore();
  });

  it('Escape does nothing while it runs, and reports no attempt', async () => {
    const { action, finish } = waiting();
    const attempt = rs.fn();
    render(<Fixture defaultOpen onDismissAttempt={attempt} body={<Save action={action} />} />);
    fireEvent.click(save());
    await pressEscape();
    expect(content()).not.toBe(null);
    expect(attempt).not.toHaveBeenCalled();
    await finish();
    expect(content()).toBe(null);
  });

  it('the other Close part and the trigger do nothing meanwhile', async () => {
    const { action } = waiting();
    const onOpenChange = rs.fn();
    render(
      <Root defaultOpen modal={false} onOpenChange={onOpenChange} data-testid='dialog'>
        <Trigger shortcut='mod+j'>Open</Trigger>
        <Content aria-label='Rule'>
          <Close>Cancel</Close>
          <Save action={action} />
        </Content>
      </Root>,
    );
    fireEvent.click(save());
    // 29306333: every Close part is disabled, without dropping focus.
    expect(button('Cancel')).toHaveAttribute('aria-disabled', 'true');
    expect(button('Cancel')).not.toHaveAttribute('aria-busy');
    expect(save()).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(button('Cancel'));
    fireEvent.click(button('Open'));
    await act(() => keys(document, ['Control+j']));
    fireEvent.click(save());
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(action).toHaveBeenCalledTimes(1);
  });

  it("a parent's close still closes it while an action runs", async () => {
    const { action } = waiting();
    const onOpenChange = rs.fn();
    const inner = (
      <Root defaultOpen onOpenChange={onOpenChange}>
        <Content aria-label='Saving'>
          <Save action={action} />
        </Content>
      </Root>
    );
    const { rerender } = render(<Fixture open body={inner} />);
    await flush();
    fireEvent.click(save());
    rerender(<Fixture open={false} body={inner} />);
    await flush();
    expect(onOpenChange.mock.calls).toEqual([
      [false, expect.objectContaining({ reason: 'parent-close' })],
    ]);
  });

  it("the app's setOpen(false) still closes it while an action runs", async () => {
    const restore = silence();
    const { action, finish, fail } = waiting();
    const onActionError = rs.fn();
    const controller = createController<DialogApi>();
    render(
      <Fixture
        controller={controller}
        defaultOpen
        onActionError={onActionError}
        body={<Save action={action} />}
      />,
    );
    fireEvent.click(save());
    await act(async () => controller.setOpen(false));
    expect(content()).toBe(null);
    // What settles after the close leaves a reopened dialog alone, and a failure is still heard.
    await act(async () => controller.setOpen(true));
    expect(save()).not.toHaveAttribute('aria-disabled');
    fireEvent.click(save());
    await finish(0);
    expect(content()).not.toBe(null);
    expect(save()).toHaveAttribute('data-pending', '');
    await act(async () => controller.setOpen(false));
    await fail('offline', 1);
    expect(onActionError.mock.calls).toEqual([['offline']]);
    restore();
  });

  it('a wait is announced once, after a second', () => {
    rs.useFakeTimers();
    const said: string[] = [];
    setAnnouncer(text => said.push(text));
    const { action } = waiting();
    const { unmount } = render(<Fixture defaultOpen body={<Save action={action} />} />);
    fireEvent.click(save());
    act(() => {
      rs.advanceTimersByTime(999);
    });
    expect(said).toEqual([]);
    act(() => {
      rs.advanceTimersByTime(5000);
    });
    expect(said).toEqual(['Loading']);
    unmount();
    setAnnouncer(undefined);
    rs.useRealTimers();
  });
});

// UI SDK ae79760a (`tests/specs/dialog.patterns.spec.ts`, "Android's back gesture").
describe("Android's back gesture (UI SDK)", () => {
  let undo: () => void = () => undefined;
  afterEach(() => {
    undo();
    rs.restoreAllMocks();
  });

  it('closes the topmost dialog with reason back and returns focus to its trigger', async () => {
    undo = emulateAndroidBack();
    const onOpenChange = rs.fn();
    render(<Fixture body={<Inner onOpenChange={onOpenChange} />} />);
    await open();
    await open('d2');
    act(() => pressBack());
    await flush();
    expect(content('d2')).toBe(null);
    expect(content()).not.toBe(null);
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'back' }),
    );
    expect(document.activeElement).toBe(byId('d2--trigger'));
  });
});

describe('UI SDK dialog fixes after c0159a7b', () => {
  // 69d62871, as the popover's content: a backdrop removed while it animates out ends its exit, so
  // it doesn't come back closed when it renders again.
  it('a backdrop removed while it animates out ends its exit at once', async () => {
    animateExit('[data-testid="dialog--backdrop"][data-state="closed"]');
    const { rerender } = render(<Fixture />);
    await open();
    await pressEscape();
    expect(byId('dialog--backdrop')).toHaveAttribute('data-state', 'closed');
    rerender(<Fixture backdrop={false} />);
    await flush();
    rerender(<Fixture />);
    await flush();
    expect(byId('dialog--backdrop')).toBe(null);
  });

  // f128ea6e, as in Popover.test.tsx: focus returns after the close (a timer for a modal dialog, a
  // microtask for a non-modal one), so the content holds its exit until then.
  it.each([
    ['controlled modal', true, true],
    ['uncontrolled modal', false, true],
    ['controlled non-modal', true, false],
  ])(
    'closing a %s dialog moves focus to the trigger before the content leaves',
    async (_, controlled, modal) => {
      function Controlled() {
        const [open, setOpen] = useState(true);
        return <Fixture modal={modal} open={open} onOpenChange={setOpen} />;
      }
      render(controlled ? <Controlled /> : <Fixture modal={modal} defaultOpen />);
      await flush();
      const inside = button('One');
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
        const trigger = byId('dialog--trigger');
        expect(leftFor).toEqual([trigger]);
        expect(document.activeElement).toBe(trigger);
        expect(inside.isConnected).toBe(false);
      } finally {
        Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', actEnv);
        document.removeEventListener('focusout', onFocusOut);
      }
    },
  );
});
