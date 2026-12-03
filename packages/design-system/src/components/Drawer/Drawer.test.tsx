import { createRef, type ReactNode, useEffect, useState } from 'react';
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  waitForElementToBeRemoved,
} from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { getTabbables } from '@zag-js/dom-query';
import { Button } from '../Button';
import { Dialog, DialogBody, DialogContent, DialogSkeleton } from '../Dialog';
import { Overlay } from '../Overlay';
import { drawerPositionerVariants } from './classes';
import { Drawer } from './Drawer';
import { DrawerBody } from './DrawerBody';
import { DrawerClose } from './DrawerClose';
import { DrawerContent } from './DrawerContent';
import { DrawerDescription } from './DrawerDescription';
import { DrawerFooter } from './DrawerFooter';
import { DrawerHeader } from './DrawerHeader';
import { DrawerResizeHandle } from './DrawerResizeHandle';
import { keepOpenUnlessAncestorCloses } from './DrawerRoot';
import { DrawerSkeleton } from './DrawerSkeleton';
import { DrawerTitle } from './DrawerTitle';
import { DrawerTrigger } from './DrawerTrigger';

describe('Attribute pass-through', () => {
  it('forwards consumer attributes to the DrawerContent element', () => {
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

    const content = screen.getByTestId('drawer--content');
    expect(content).toHaveAttribute('data-analytics-id', 'DRAWER_CONTENT');
    expect(content).toHaveAttribute('aria-describedby', 'custom-desc');
    expect(content).toHaveClass('custom-class');
    expect(content).toHaveAttribute('role', 'dialog');
  });

  it('forwards data-analytics-id to the DrawerTrigger <button>', () => {
    render(
      <Drawer>
        <DrawerTrigger data-testid='trigger' data-analytics-id='OPEN_DRAWER'>
          Open
        </DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Title</DrawerTitle>
          </DrawerHeader>
          <DrawerBody>Body</DrawerBody>
        </DrawerContent>
      </Drawer>,
    );

    const trigger = screen.getByTestId('trigger');
    expect(trigger.tagName).toBe('BUTTON');
    expect(trigger).toHaveAttribute('data-analytics-id', 'OPEN_DRAWER');
  });

  it('forwards data-analytics-id to the default DrawerClose icon <button>', () => {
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

    const close = screen.getByTestId('close');
    expect(close.tagName).toBe('BUTTON');
    expect(close).toHaveAttribute('data-analytics-id', 'CLOSE_DRAWER');
  });

  it('preserves analytics on the cancel button via DrawerClose asChild', () => {
    render(
      <Drawer open>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Title</DrawerTitle>
          </DrawerHeader>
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

    const cancel = screen.getByTestId('cancel');
    expect(cancel.tagName).toBe('BUTTON');
    expect(cancel).toHaveAttribute('data-analytics-id', 'CANCEL_DRAWER');
  });
});

describe('Handler composition', () => {
  it('consumer onClick on DrawerTrigger fires alongside Ark open behavior', async () => {
    const onClick = rs.fn();

    render(
      <Drawer>
        <DrawerTrigger data-testid='trigger' onClick={onClick}>
          Open
        </DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Title</DrawerTitle>
          </DrawerHeader>
          <DrawerBody>Body</DrawerBody>
        </DrawerContent>
      </Drawer>,
    );

    await userEvent.click(screen.getByTestId('trigger'));

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('Body')).toBeVisible();
  });

  it('consumer onMouseDown on DrawerResizeHandle composes with internal drag start', () => {
    const onMouseDown = rs.fn();

    render(
      <Drawer open minWidth={100}>
        <DrawerContent>
          <DrawerResizeHandle data-testid='resize' onMouseDown={onMouseDown} />
          <DrawerHeader>
            <DrawerTitle>Title</DrawerTitle>
          </DrawerHeader>
          <DrawerBody>Body</DrawerBody>
        </DrawerContent>
      </Drawer>,
    );

    const handle = screen.getByTestId('resize');
    fireEvent.mouseDown(handle, { clientX: 500 });
    fireEvent.mouseUp(document);

    expect(onMouseDown).toHaveBeenCalledTimes(1);
  });

  it('consumer onClick on a DrawerClose asChild Button fires alongside Ark close behavior', async () => {
    const onClick = rs.fn();

    render(
      <Drawer>
        <DrawerTrigger asChild>
          <Button data-testid='trigger'>Open</Button>
        </DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Title</DrawerTitle>
          </DrawerHeader>
          <DrawerBody>Body</DrawerBody>
          <DrawerFooter>
            <DrawerClose asChild>
              <Button data-testid='cancel' onClick={onClick}>
                Cancel
              </Button>
            </DrawerClose>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>,
    );

    await userEvent.click(screen.getByTestId('trigger'));
    const cancel = await screen.findByTestId('cancel');

    await userEvent.click(cancel);

    expect(onClick).toHaveBeenCalledTimes(1);
    await waitForElementToBeRemoved(() => screen.queryByText('Body'));
  });
});

describe('Dismissable callbacks', () => {
  it('fires onEscapeKeyDown when the user presses Escape', async () => {
    const onEscapeKeyDown = rs.fn();

    render(
      <Drawer open onEscapeKeyDown={onEscapeKeyDown}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Title</DrawerTitle>
          </DrawerHeader>
          <DrawerBody>Body</DrawerBody>
        </DrawerContent>
      </Drawer>,
    );

    // Ark UI's dismissable layer is registered via `defer: true` (raf) plus
    // an internal `setTimeout(0)` for the pointerdown listener — wait a tick
    // past both before firing the synthetic event.
    await screen.findByText('Body');
    await new Promise(resolve => setTimeout(resolve, 50));
    fireEvent.keyDown(document, { key: 'Escape' });

    expect(onEscapeKeyDown).toHaveBeenCalledTimes(1);
    const [event] = onEscapeKeyDown.mock.calls[0] ?? [];
    expect(event).toMatchObject({ key: 'Escape' });
  });

  it('fires onInteractOutside when the user clicks outside the drawer content', async () => {
    const onInteractOutside = rs.fn();

    render(
      <Drawer open onInteractOutside={onInteractOutside}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Title</DrawerTitle>
          </DrawerHeader>
          <DrawerBody>Body</DrawerBody>
        </DrawerContent>
      </Drawer>,
    );

    await screen.findByText('Body');
    await new Promise(resolve => setTimeout(resolve, 50));
    fireEvent.pointerDown(document.body, { clientX: 0, clientY: 0 });
    // The dismissable layer dispatches the user-facing callback via a deferred
    // custom event; let it propagate before asserting.
    await new Promise(resolve => setTimeout(resolve, 50));

    expect(onInteractOutside).toHaveBeenCalled();
  });
});

describe('DrawerResizeHandle', () => {
  it('forwards data-analytics-id to the resize-handle <button>', () => {
    render(
      <Drawer open>
        <DrawerContent>
          <DrawerResizeHandle data-testid='resize' data-analytics-id='DRAWER_RESIZE' />
          <DrawerHeader>
            <DrawerTitle>Title</DrawerTitle>
          </DrawerHeader>
          <DrawerBody>Body</DrawerBody>
        </DrawerContent>
      </Drawer>,
    );

    const handle = screen.getByTestId('resize');
    expect(handle.tagName).toBe('BUTTON');
    expect(handle).toHaveAttribute('data-analytics-id', 'DRAWER_RESIZE');
  });

  it('fires onResizeStart on mousedown and onResizeEnd with final width on mouseup', () => {
    const onResizeStart = rs.fn();
    const onResizeEnd = rs.fn<(width: number) => void>();

    render(
      <Drawer open minWidth={100} maxWidth={1000}>
        <DrawerContent>
          <DrawerResizeHandle
            data-testid='resize'
            onResizeStart={onResizeStart}
            onResizeEnd={onResizeEnd}
          />
          <DrawerHeader>
            <DrawerTitle>Title</DrawerTitle>
          </DrawerHeader>
          <DrawerBody>Body</DrawerBody>
        </DrawerContent>
      </Drawer>,
    );

    const handle = screen.getByTestId('resize');

    fireEvent.mouseDown(handle, { clientX: 500 });
    expect(onResizeStart).toHaveBeenCalledTimes(1);
    expect(onResizeEnd).not.toHaveBeenCalled();

    // Moving left increases width: delta = startX - clientX = 500 - 200 = 300.
    // jsdom reports offsetWidth = 0, so startWidth = 0 and newWidth = clamp(300, 100, 1000) = 300.
    fireEvent.mouseMove(document, { clientX: 200 });
    fireEvent.mouseUp(document);

    expect(onResizeEnd).toHaveBeenCalledTimes(1);
    expect(onResizeEnd).toHaveBeenCalledWith(300);
  });
});

describe('DrawerHeader grouping of DrawerTitle / DrawerDescription', () => {
  it('stacks DrawerTitle and DrawerDescription in a column, with DrawerDescription cascading data-testid', () => {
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

    const description = screen.getByTestId('drawer--description');
    expect(description).toHaveAttribute('data-slot', 'drawer-description');
    expect(description).toHaveTextContent('Supporting text');

    const title = screen.getByText('Title');
    // Title and description share the same generated column wrapper as parent.
    expect(title.parentElement).toBe(description.parentElement);
    expect(title.parentElement?.className).toContain('flex-col');
  });

  it('keeps a trailing non-title/description child (e.g. a nested trigger) as a row sibling, not swallowed into the column', () => {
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

    const description = screen.getByTestId('drawer--description');
    const extra = screen.getByTestId('extra');
    // The extra trailing child must NOT be inside the title/description column.
    expect(extra.parentElement).not.toBe(description.parentElement);
  });

  it('wires aria-describedby from the dialog content to DrawerDescription', () => {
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

    const dialog = screen.getByRole('dialog');
    const describedBy = dialog.getAttribute('aria-describedby');
    expect(describedBy).toBeTruthy();

    const descriptionEl = describedBy ? document.getElementById(describedBy) : null;
    expect(descriptionEl).toHaveTextContent('Supporting text');
  });

  it('does not expose a description element when no DrawerDescription is present', () => {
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

    // Ark's dialog machine always reserves a description id on aria-describedby,
    // whether or not a Dialog.Description is mounted — assert no element answers it.
    const describedBy = screen.getByRole('dialog').getAttribute('aria-describedby');
    const descriptionEl = describedBy ? document.getElementById(describedBy) : null;
    expect(descriptionEl).toBeNull();
  });
});

// zag registers a dismissable layer through raf / nextTick / setTimeout(0); give every one a turn.
const flushLayers = async () => {
  for (let i = 0; i < 10; i++) {
    await act(() => new Promise(resolve => setTimeout(resolve, 20)));
  }
};

describe('Overlay handoff', () => {
  // A Dialog that closes while a sibling Drawer mounts in the same commit (zag >= 1.43.1 registers
  // the drawer's layer synchronously, above the closing dialog). The drawer must be mounted
  // conditionally — an always-mounted Drawer does not hit the race.
  it('keeps a freshly mounted Drawer open when a closing Dialog hands off to it', async () => {
    const user = userEvent.setup();
    const onDrawerOpenChange = rs.fn();

    const Flow = () => {
      const [dialogOpen, setDialogOpen] = useState(true);
      const [drawerOpen, setDrawerOpen] = useState(false);
      return (
        <>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogContent>
              <DialogBody>
                <Button
                  onClick={() => {
                    setDialogOpen(false);
                    setDrawerOpen(true);
                  }}
                >
                  Continue
                </Button>
              </DialogBody>
            </DialogContent>
          </Dialog>
          {drawerOpen && (
            <Drawer
              open
              onOpenChange={open => {
                onDrawerOpenChange(open);
                setDrawerOpen(open);
              }}
            >
              <DrawerContent>
                <DrawerBody>Drawer body</DrawerBody>
              </DrawerContent>
            </Drawer>
          )}
        </>
      );
    };

    render(<Flow />);
    await flushLayers();
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    await flushLayers();

    expect(onDrawerOpenChange).not.toHaveBeenCalledWith(false);
    expect(screen.getByText('Drawer body')).toBeInTheDocument();
  });

  // Ark's Dialog.Root renders no DOM, so a follow-up Drawer can sit next to DialogContent inside the
  // closing Dialog's root. Only overlays rendered inside the content are its descendants.
  it('keeps a Drawer rendered beside the closing DialogContent open', async () => {
    const user = userEvent.setup();
    const onDrawerOpenChange = rs.fn();

    const Flow = () => {
      const [step, setStep] = useState<'create' | 'continue'>('create');
      return (
        <Dialog open={step === 'create'}>
          <DialogContent>
            <DialogBody>
              <Button onClick={() => setStep('continue')}>Continue</Button>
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
    await flushLayers();
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    await flushLayers();

    expect(onDrawerOpenChange).not.toHaveBeenCalledWith(false);
    expect(screen.getByText('Drawer body')).toBeInTheDocument();
  });

  // jsdom has no exit animation, so a nested Drawer unmounts before its parent's layer leaves the
  // stack and the cascade never reaches it — exercise the ancestry check directly.
  it('lets only a React-ancestor layer dismiss a Drawer', () => {
    const request = (targetLayer?: HTMLElement) =>
      new CustomEvent('layer:request-dismiss', {
        cancelable: true,
        detail: { originalLayer: document.body, targetLayer, originalIndex: 1, targetIndex: 0 },
      });
    const layer = (id: string) => Object.assign(document.createElement('div'), { id });
    const handler = keepOpenUnlessAncestorCloses(['grandparent', 'parent']);

    const fromParent = request(layer('parent'));
    handler(fromParent);
    expect(fromParent.defaultPrevented).toBe(false);

    const fromGrandparent = request(layer('grandparent'));
    handler(fromGrandparent);
    expect(fromGrandparent.defaultPrevented).toBe(false);

    const fromSibling = request(layer('sibling-dialog'));
    handler(fromSibling);
    expect(fromSibling.defaultPrevented).toBe(true);

    const withoutTarget = request();
    handler(withoutTarget);
    expect(withoutTarget.defaultPrevented).toBe(true);
  });

  // The closing dialog's focus trap returns focus to the page button that opened it.
  // A modal drawer can't lose focus by user action, so that move must not dismiss it.
  it('keeps a modal Drawer open when focus is moved outside programmatically', async () => {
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

    await screen.findByText('Body');
    await flushLayers();
    act(() => screen.getByRole('button', { name: 'Add', hidden: true }).focus());
    await flushLayers();

    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });

  it('still closes a non-modal Drawer when focus moves outside', async () => {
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

    await screen.findByText('Body');
    await flushLayers();
    act(() => screen.getByRole('button', { name: 'Elsewhere' }).focus());
    await flushLayers();

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  // A nested dialog's exit animation keeps its content mounted for a moment; focus that lands on
  // one of its buttons is not the user leaving the non-modal parent.
  it('keeps a non-modal Drawer open when focus lands inside an exiting dialog layer', async () => {
    const onOpenChange = rs.fn();

    render(
      <>
        <div data-scope='dialog' data-part='content' data-state='closed'>
          <button type='button'>Leave without saving</button>
        </div>
        <Drawer open modal={false} onOpenChange={onOpenChange}>
          <DrawerContent>
            <DrawerBody>Body</DrawerBody>
          </DrawerContent>
        </Drawer>
      </>,
    );

    await screen.findByText('Body');
    await flushLayers();
    act(() => screen.getByRole('button', { name: 'Leave without saving' }).focus());
    await flushLayers();

    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });
});

// zag returns focus on close only through the modal focus trap; a non-modal drawer does it itself.
describe('Non-modal focus return', () => {
  interface NonModalDrawerProps {
    modal?: boolean;
    closeOnOutsideClick?: boolean;
  }

  const NonModalDrawer = ({ modal = false, closeOnOutsideClick }: NonModalDrawerProps) => {
    const [open, setOpen] = useState(false);
    const handleOpen = () => setOpen(true);

    return (
      <>
        <Button onClick={handleOpen}>Open</Button>
        <Button onClick={handleOpen}>Open another</Button>
        <button type='button'>Elsewhere</button>
        <p>Page text</p>
        <Drawer
          open={open}
          onOpenChange={setOpen}
          modal={modal}
          overlay={false}
          closeOnOutsideClick={closeOnOutsideClick}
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
    await screen.findByText('Body');
    await flushLayers();
    act(() => screen.getByRole('button', { name: /close/i }).focus());
  };

  it('returns focus to the element that opened the drawer when it closes', async () => {
    const user = userEvent.setup();
    render(<NonModalDrawer />);
    const opener = screen.getByRole('button', { name: 'Open' });
    const focus = rs.spyOn(opener, 'focus');

    await openFromButton(user);
    await user.keyboard('{Escape}');
    await flushLayers();

    expect(screen.queryByText('Body')).toBeNull();
    expect(document.activeElement).toBe(opener);
    // The page behind a non-modal drawer may have been scrolled; returning focus must not undo that.
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it('leaves focus where the user moved it when the drawer closes', async () => {
    const user = userEvent.setup();
    render(<NonModalDrawer />);

    await openFromButton(user);
    const elsewhere = screen.getByRole('button', { name: 'Elsewhere' });
    act(() => elsewhere.focus());
    await flushLayers();

    expect(screen.queryByText('Body')).toBeNull();
    expect(document.activeElement).toBe(elsewhere);
  });

  it('does not return focus when a click on the page closes the drawer', async () => {
    const user = userEvent.setup();
    render(<NonModalDrawer />);

    await openFromButton(user);
    await user.click(screen.getByText('Page text'));
    await flushLayers();

    expect(screen.queryByText('Body')).toBeNull();
    expect(document.activeElement).not.toBe(screen.getByRole('button', { name: 'Open' }));
  });

  it('returns focus to the page element that last retargeted the open drawer', async () => {
    const user = userEvent.setup();
    render(<NonModalDrawer closeOnOutsideClick={false} />);

    await openFromButton(user);
    await user.click(screen.getByRole('button', { name: 'Open another' }));
    await flushLayers();
    act(() => screen.getByRole('button', { name: /close/i }).focus());
    await user.keyboard('{Escape}');
    await flushLayers();

    expect(screen.queryByText('Body')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Open another' }));
  });

  it('returns focus to the DrawerTrigger when a pointer press did not focus it', async () => {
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

    // Safari does not focus a clicked button; fireEvent.click opens without focusing it either.
    fireEvent.click(screen.getByTestId('trigger'));
    await screen.findByText('Body');
    await flushLayers();
    act(() => screen.getByRole('button', { name: /close/i }).focus());
    await user.keyboard('{Escape}');
    await flushLayers();

    expect(screen.queryByText('Body')).toBeNull();
    expect(document.activeElement).toBe(screen.getByTestId('trigger'));
  });

  it('leaves focus in another open drawer when this one closes', async () => {
    const DrawerBesideDrawer = ({ open }: { open: boolean }) => (
      <>
        <Button>Open</Button>
        <Drawer open modal={false} overlay={false}>
          <DrawerContent>
            <DrawerBody>
              <input aria-label='Name' />
            </DrawerBody>
          </DrawerContent>
        </Drawer>
        <Drawer open={open} modal={false} overlay={false}>
          <DrawerContent>
            <DrawerBody>Body</DrawerBody>
          </DrawerContent>
        </Drawer>
      </>
    );

    const { rerender } = render(<DrawerBesideDrawer open={false} />);
    await flushLayers();
    act(() => screen.getByRole('button', { name: 'Open' }).focus());
    rerender(<DrawerBesideDrawer open />);
    await screen.findByText('Body');
    await flushLayers();
    const input = screen.getByRole('textbox', { name: 'Name' });
    act(() => input.focus());
    rerender(<DrawerBesideDrawer open={false} />);
    await flushLayers();

    expect(document.activeElement).toBe(input);
  });

  it('keeps an open drawer open, with focus inside, when modal changes', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<NonModalDrawer />);

    await openFromButton(user);
    rerender(<NonModalDrawer modal />);
    await flushLayers();

    expect(screen.getByText('Body')).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /close/i }));
  });
});

describe('Stacking without a zag layer', () => {
  // zag sets --layer-index only on registered layers; without the ,0 fallback the whole
  // calc() is invalid and z-index falls back to auto, so the drawer renders under tables.
  it('keeps the positioner and overlay z-index valid when --layer-index is unset', () => {
    expect(drawerPositionerVariants()).toContain('var(--layer-index,0)');
    render(<Overlay data-testid='overlay' />);
    expect(screen.getByTestId('overlay').className).toContain('var(--layer-index,0)');
  });
});

describe('Exit complete', () => {
  const BACKDROP = '[data-scope="dialog"][data-part="backdrop"]';

  afterEach(() => {
    rs.restoreAllMocks();
  });

  // jsdom has no CSS animations; make only the backdrop "animate" so it finishes last, as in a browser.
  // zag caches computed styles per node, so call this before the drawer mounts.
  const animateBackdrop = () => {
    const realGetComputedStyle = window.getComputedStyle.bind(window);
    rs.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) => {
      if (!element.matches(BACKDROP)) return realGetComputedStyle(element, pseudo);
      return {
        get animationName() {
          return element.getAttribute('data-state') === 'closed' ? 'exit' : 'enter';
        },
        animationDuration: '0.2s',
        display: 'block',
      } as unknown as CSSStyleDeclaration;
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
        <DialogBody>Body</DialogBody>
      </DialogContent>
    </Dialog>
  );

  it('fires once after the drawer closes', async () => {
    const onExitComplete = rs.fn();
    const { rerender } = render(<ExitDrawer open onExitComplete={onExitComplete} />);
    rerender(<ExitDrawer open={false} onExitComplete={onExitComplete} />);
    await waitFor(() => expect(onExitComplete).toHaveBeenCalledTimes(1));
    await flushLayers();
    expect(onExitComplete).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('exit-drawer--content')).toBeNull();
    expect(document.querySelector(BACKDROP)).toBeNull();
  });

  it('waits for the backdrop when it outlives the content', async () => {
    animateBackdrop();
    const onExitComplete = rs.fn();
    const { rerender } = render(<ExitDrawer open onExitComplete={onExitComplete} />);
    rerender(<ExitDrawer open={false} onExitComplete={onExitComplete} />);
    await waitForElementToBeRemoved(() => screen.queryByTestId('exit-drawer--content'));
    expect(onExitComplete).not.toHaveBeenCalled();
    fireEvent.animationEnd(document.querySelector(BACKDROP) as Element);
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

  it.each([
    { name: 'Drawer', Root: ExitDrawer, testId: 'exit-drawer' },
    { name: 'Dialog', Root: ExitDialog, testId: 'exit-dialog' },
  ])(
    '$name fires once when overlay turns off while the backdrop still fades',
    async ({ Root, testId }) => {
      animateBackdrop();
      const onExitComplete = rs.fn();
      const { rerender } = render(<Root open onExitComplete={onExitComplete} />);
      rerender(<Root open={false} onExitComplete={onExitComplete} />);
      await waitForElementToBeRemoved(() => screen.queryByTestId(`${testId}--content`));
      const backdrop = screen.getByTestId(`${testId}--overlay`);
      rerender(<Root open={false} overlay={false} onExitComplete={onExitComplete} />);
      fireEvent.animationEnd(backdrop);
      await waitFor(() => expect(onExitComplete).toHaveBeenCalledTimes(1));
      await flushLayers();
      expect(onExitComplete).toHaveBeenCalledTimes(1);
      expect(screen.queryByTestId(`${testId}--overlay`)).toBeNull();

      // The new value applies on the next open.
      rerender(<Root open overlay={false} onExitComplete={onExitComplete} />);
      await screen.findByTestId(`${testId}--content`);
      expect(screen.queryByTestId(`${testId}--overlay`)).toBeNull();
    },
  );

  it('fires once in total when the drawer reopens before the backdrop finishes', async () => {
    animateBackdrop();
    const onExitComplete = rs.fn();
    const { rerender } = render(<ExitDrawer open onExitComplete={onExitComplete} />);
    rerender(<ExitDrawer open={false} onExitComplete={onExitComplete} />);
    await waitForElementToBeRemoved(() => screen.queryByTestId('exit-drawer--content'));
    rerender(<ExitDrawer open onExitComplete={onExitComplete} />);
    await screen.findByTestId('exit-drawer--content');
    rerender(<ExitDrawer open={false} onExitComplete={onExitComplete} />);
    await waitForElementToBeRemoved(() => screen.queryByTestId('exit-drawer--content'));
    fireEvent.animationEnd(document.querySelector(BACKDROP) as Element);
    await waitFor(() => expect(onExitComplete).toHaveBeenCalledTimes(1));
    await flushLayers();
    expect(onExitComplete).toHaveBeenCalledTimes(1);
  });

  it('fires once when the drawer closes in a hidden tab', async () => {
    // The backdrop "animates" and gets no animationend, so only zag's hidden-tab branch, which
    // unmounts the panel and the backdrop at once, can finish the exit.
    animateBackdrop();
    const onExitComplete = rs.fn();
    const { rerender } = render(<ExitDrawer open onExitComplete={onExitComplete} />);
    rs.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    rerender(<ExitDrawer open={false} onExitComplete={onExitComplete} />);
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
    await waitForElementToBeRemoved(() => screen.queryByTestId('exit-drawer--content'));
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

  it('calls the latest callback when the handler changes during the exit', async () => {
    const first = rs.fn();
    const second = rs.fn();
    const { rerender } = render(<ExitDrawer open onExitComplete={first} />);
    rerender(<ExitDrawer open={false} onExitComplete={first} />);
    rerender(<ExitDrawer open={false} onExitComplete={second} />);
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
    await waitForElementToBeRemoved(() => screen.queryByTestId('exit-drawer--content'));

    // Finish the backdrop's exit in the microtask right after React commits the update below:
    // React runs that commit's passive effects only in a later task.
    const backdrop = document.querySelector(BACKDROP) as Element;
    const observer = new MutationObserver(() => backdrop.dispatchEvent(new Event('animationend')));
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

// What a frame shows while its panel's code loads: an open root whose content holds only the skeleton.
describe('DrawerSkeleton', () => {
  afterEach(() => {
    rs.restoreAllMocks();
  });

  interface OpenSkeletonProps {
    onOpenChange?: (open: boolean) => void;
  }

  const DrawerWithSkeleton = ({ onOpenChange }: OpenSkeletonProps) => (
    <Drawer open onOpenChange={onOpenChange} data-testid='s'>
      <DrawerContent>
        <DrawerSkeleton title='Edit user' description='Jane Cooper' />
      </DrawerContent>
    </Drawer>
  );

  const DialogWithSkeleton = ({ onOpenChange }: OpenSkeletonProps) => (
    <Dialog open onOpenChange={onOpenChange} data-testid='s'>
      <DialogContent>
        <DialogSkeleton title='Edit user' description='Jane Cooper' />
      </DialogContent>
    </Dialog>
  );

  const overlays = [
    ['Drawer', DrawerWithSkeleton],
    ['Dialog', DialogWithSkeleton],
  ] as const;

  const inDrawer = (skeleton: ReactNode) => (
    <Drawer open data-testid='s'>
      <DrawerContent>{skeleton}</DrawerContent>
    </Drawer>
  );

  it.each(overlays)(
    "%s: names and describes the dialog with the skeleton's title and description",
    async (_, Overlay) => {
      render(<Overlay />);
      // zag links the title and the description a frame after open, if they are rendered by then.
      await flushLayers();

      const content = screen.getByTestId('s--content');
      const labelledBy = content.getAttribute('aria-labelledby');
      const describedBy = content.getAttribute('aria-describedby');
      expect(labelledBy ? document.getElementById(labelledBy) : null).toHaveTextContent(
        'Edit user',
      );
      expect(describedBy ? document.getElementById(describedBy) : null).toHaveTextContent(
        'Jane Cooper',
      );
    },
  );

  it.each(overlays)(
    '%s: keeps every element out of the tab order and focuses the content',
    async (_, Overlay) => {
      // jsdom has no layout, so zag's tabbable check would see nothing as visible: report a width
      // as a browser does, so a tabbable × would take the initial focus here too.
      rs.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(100);
      render(<Overlay />);
      await flushLayers();

      const content = screen.getByTestId('s--content');
      expect(document.activeElement).toBe(content);
      expect(screen.getByTestId('s--skeleton--close')).toHaveAttribute('tabindex', '-1');
      expect(getTabbables(content)).toEqual([]);
    },
  );

  it.each(overlays)(
    '%s: closes from the × and keeps focus off it on mousedown',
    async (_, Overlay) => {
      const onOpenChange = rs.fn();
      render(<Overlay onOpenChange={onOpenChange} />);
      await flushLayers();
      const close = screen.getByTestId('s--skeleton--close');

      // fireEvent returns false when a handler prevented the default: a press does not focus the ×.
      expect(fireEvent.mouseDown(close)).toBe(false);
      fireEvent.click(close);

      await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    },
  );

  it('renders two default rows and two footer bars, the slots, and no footer for null', () => {
    const { rerender } = render(inDrawer(<DrawerSkeleton title='Edit user' />));

    const rows = Array.from(screen.getByTestId('s--skeleton--body').children);
    expect(rows).toHaveLength(2);
    for (const row of rows) expect(row).toHaveAttribute('aria-hidden', 'true');
    const footerBars = Array.from(screen.getByTestId('s--skeleton--footer').children);
    expect(footerBars).toHaveLength(1);
    expect(footerBars[0]).toHaveAttribute('aria-hidden', 'true');
    expect(footerBars[0]?.children).toHaveLength(2);

    rerender(
      inDrawer(
        <DrawerSkeleton title='Edit user' footer={<div data-testid='footer-slot' />}>
          <div data-testid='body-slot' />
        </DrawerSkeleton>,
      ),
    );
    expect(Array.from(screen.getByTestId('s--skeleton--body').children)).toEqual([
      screen.getByTestId('body-slot'),
    ]);
    expect(Array.from(screen.getByTestId('s--skeleton--footer').children)).toEqual([
      screen.getByTestId('footer-slot'),
    ]);

    rerender(inDrawer(<DrawerSkeleton title='Edit user' footer={null} />));
    expect(screen.queryByTestId('s--skeleton--footer')).toBeNull();
  });

  it('sets data-slot and the test id on its root and forwards ref', () => {
    const ref = createRef<HTMLDivElement>();
    const { rerender } = render(inDrawer(<DrawerSkeleton ref={ref} title='Edit user' />));

    const root = screen.getByTestId('s--skeleton');
    expect(root).toHaveAttribute('data-slot', 'drawer-skeleton');
    expect(ref.current).toBe(root);
    // Its parts sit under its own id, apart from the panel's `s--header` that replaces it.
    expect(root).toContainElement(screen.getByTestId('s--skeleton--header'));

    rerender(inDrawer(<DrawerSkeleton data-testid='loading' title='Edit user' />));
    expect(screen.getByTestId('loading')).toContainElement(screen.getByTestId('loading--header'));
  });
});
