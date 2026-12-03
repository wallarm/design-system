import { useState } from 'react';
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { Button } from '../Button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '../Dialog';
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerHeader,
  DrawerSkeleton,
  DrawerTitle,
} from '../Drawer';
import { createDeferred } from './__tests__/createDeferred';
import { flushLayers } from './__tests__/overlayTestUtils';
import { defineOverlay } from './defineOverlay';
import { OverlayProvider } from './OverlayProvider';
import { OverlayScope } from './OverlayScope';
import type { OverlayDefinition, OverlayFrameProps, OverlayProps } from './types';
import { useOverlay } from './useOverlay';
import { useOverlayGuard } from './useOverlayGuard';

type Confirm = () => boolean | Promise<boolean>;

const TWO_GUARDS_WARNING =
  '[OverlayManager] Two useOverlayGuard calls are active in one overlay: only the last one registered guards it. Keep one guard per overlay.';
const NO_OVERLAY_WARNING =
  '[OverlayManager] useOverlayGuard has no effect outside a managed overlay or below an OverlayScope: call it in a component that an overlay opened with useOverlay renders.';

interface GuardedProps extends OverlayProps<string> {
  /** The guard's confirm; without one, a blocked dismissal is ignored. */
  confirm?: Confirm;
}

/** Blocks dismissal until its Unblock button is pressed. */
const GuardedDialog = ({ confirm, controller }: GuardedProps) => {
  const [block, setBlock] = useState(true);
  useOverlayGuard({ block, confirm });
  const handleUnblock = () => setBlock(false);
  // A dismissal sent by the overlay's own code, as a hand-made Cancel button may do.
  const handleCancel = () => controller.rootProps.onOpenChange(false);
  const handleSave = () => controller.close('saved');
  return (
    <Dialog {...controller.rootProps} data-testid='guarded'>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit user</DialogTitle>
        </DialogHeader>
        <DialogFooter>
          <Button data-testid='guarded-unblock' onClick={handleUnblock}>
            Unblock
          </Button>
          <Button data-testid='guarded-cancel' onClick={handleCancel}>
            Cancel
          </Button>
          <Button data-testid='guarded-save' onClick={handleSave}>
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
const GuardedOverlay = defineOverlay(async () => GuardedDialog);

/** Blocks every dismissal of the overlay it renders in, and asks `confirm` when it has one. */
const BlockingGuard = ({ confirm }: { confirm?: Confirm }) => {
  useOverlayGuard({ block: true, confirm });
  return null;
};

/** Two guards in one overlay; the first one, which has no confirm, can unmount and mount again. */
const TwoGuardsDialog = ({ confirm, controller }: GuardedProps) => {
  const [showFirst, setShowFirst] = useState(true);
  const handleToggleFirst = () => setShowFirst(shown => !shown);
  return (
    <Dialog {...controller.rootProps} data-testid='guarded'>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit user</DialogTitle>
        </DialogHeader>
        {showFirst && <BlockingGuard />}
        <BlockingGuard confirm={confirm} />
        <DialogFooter>
          <Button data-testid='toggle-first' onClick={handleToggleFirst}>
            Toggle the first guard
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
const TwoGuardsOverlay = defineOverlay(async () => TwoGuardsDialog);

/** A managed dialog that embeds a remote: the remote's guard sits below an OverlayScope. */
const ScopedGuardDialog = ({ controller }: GuardedProps) => (
  <Dialog {...controller.rootProps} data-testid='guarded'>
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Edit user</DialogTitle>
      </DialogHeader>
      <OverlayScope>
        <BlockingGuard />
      </OverlayScope>
    </DialogContent>
  </Dialog>
);
const ScopedGuardOverlay = defineOverlay(async () => ScopedGuardDialog);

/** A framed panel: it renders no root, so the hook is its only way to guard one. */
const GuardedPanel = ({ confirm }: GuardedProps) => {
  useOverlayGuard({ block: true, confirm });
  return (
    <>
      <DrawerHeader>
        <DrawerTitle>Edit user</DrawerTitle>
      </DrawerHeader>
      <DrawerBody>
        <span data-testid='panel-field' />
      </DrawerBody>
    </>
  );
};
const PanelFrame = ({ controller, children }: OverlayFrameProps<GuardedProps>) => (
  <Drawer {...controller.rootProps} data-testid='guarded'>
    <DrawerContent>{children}</DrawerContent>
  </Drawer>
);
const PanelSkeleton = () => <DrawerSkeleton title='Edit user' />;
const FramedGuardedOverlay = defineOverlay(async () => GuardedPanel, {
  frame: PanelFrame,
  skeleton: PanelSkeleton,
});

interface OpenerProps {
  definition?: OverlayDefinition<{ confirm?: Confirm }, string>;
  confirm?: Confirm;
  onResult: (result?: string) => void;
}
const Opener = ({ definition = GuardedOverlay, confirm, onResult }: OpenerProps) => {
  const overlay = useOverlay(definition);
  const handleClick = async () => onResult(await overlay.open({ confirm }));
  return (
    <Button data-testid='open' onClick={handleClick}>
      Open
    </Button>
  );
};

interface OpenGuardedOptions {
  definition?: OpenerProps['definition'];
  confirm?: Confirm;
  onError?: (error: unknown) => void;
}

/** Opens the overlay through a real provider and waits until zag listens for dismissals. */
const openGuarded = async ({ definition, confirm, onError }: OpenGuardedOptions = {}) => {
  const user = userEvent.setup();
  const onResult = rs.fn();
  render(
    <OverlayProvider onError={onError}>
      <Opener definition={definition} confirm={confirm} onResult={onResult} />
    </OverlayProvider>,
  );
  await user.click(screen.getByTestId('open'));
  const content = await screen.findByTestId('guarded--content');
  await flushLayers();
  return { user, onResult, content };
};

/** A press outside the open overlay, as on its backdrop. */
const pressOutside = async () => {
  fireEvent.pointerDown(document.body, { clientX: 0, clientY: 0 });
  await flushLayers();
};

describe('useOverlayGuard', () => {
  afterEach(() => {
    rs.unstubAllGlobals();
    rs.restoreAllMocks();
  });

  it('ignores Escape, an outside press and the × while block is true without confirm', async () => {
    const { user, onResult, content } = await openGuarded();

    await user.keyboard('{Escape}');
    await pressOutside();
    await user.click(screen.getByTestId('guarded--close'));
    await flushLayers();

    expect(content).toHaveAttribute('data-state', 'open');
    expect(onResult).not.toHaveBeenCalled();

    await user.click(screen.getByTestId('guarded-unblock'));
    await user.keyboard('{Escape}');

    await waitFor(() => expect(onResult).toHaveBeenCalledExactlyOnceWith(undefined));
  });

  it('closes when confirm resolves true, and stays open when it resolves false', async () => {
    // A promise first, then a plain boolean: confirm may return either.
    const confirm = rs.fn<Confirm>().mockResolvedValueOnce(false).mockReturnValueOnce(true);
    const { user, onResult, content } = await openGuarded({ confirm });

    await user.keyboard('{Escape}');
    await flushLayers();

    expect(confirm).toHaveBeenCalledOnce();
    expect(content).toHaveAttribute('data-state', 'open');
    expect(onResult).not.toHaveBeenCalled();

    await user.keyboard('{Escape}');

    await waitFor(() => expect(onResult).toHaveBeenCalledExactlyOnceWith(undefined));
    expect(confirm).toHaveBeenCalledTimes(2);
  });

  it('runs one confirm at a time on a double Escape', async () => {
    const answer = createDeferred<boolean>();
    const confirm = rs.fn<Confirm>(() => answer.promise);
    const { user, onResult } = await openGuarded({ confirm });

    await user.keyboard('{Escape}{Escape}');
    await flushLayers();
    expect(confirm).toHaveBeenCalledOnce();

    await act(async () => answer.resolve(true));

    await waitFor(() => expect(onResult).toHaveBeenCalledExactlyOnceWith(undefined));
    expect(confirm).toHaveBeenCalledOnce();
  });

  it('keeps the overlay open and reports to onError when confirm throws or rejects', async () => {
    const thrown = new Error('confirm threw');
    const rejected = new Error('confirm rejected');
    const confirm = rs
      .fn<Confirm>()
      .mockImplementationOnce(() => {
        throw thrown;
      })
      .mockRejectedValueOnce(rejected)
      .mockReturnValueOnce(true);
    const onError = rs.fn();
    const { user, onResult, content } = await openGuarded({ confirm, onError });

    await user.keyboard('{Escape}');
    await waitFor(() => expect(onError).toHaveBeenCalledExactlyOnceWith(thrown));
    await user.keyboard('{Escape}');
    await waitFor(() => expect(onError).toHaveBeenLastCalledWith(rejected));
    await flushLayers();

    expect(content).toHaveAttribute('data-state', 'open');
    expect(onResult).not.toHaveBeenCalled();

    // Neither error left the confirm running: the next dismissal asks again.
    await user.keyboard('{Escape}');

    await waitFor(() => expect(onResult).toHaveBeenCalledExactlyOnceWith(undefined));
    expect(onError).toHaveBeenCalledTimes(2);
  });

  it('sends an onError throw from a confirm error to reportError', async () => {
    const reportError = rs.fn();
    rs.stubGlobal('reportError', reportError);
    const confirmError = new Error('confirm');
    const onErrorThrow = new Error('onError');
    const onError = rs.fn(() => {
      throw onErrorThrow;
    });
    const confirm = rs.fn<Confirm>(() => Promise.reject(confirmError));
    const { user, content } = await openGuarded({ confirm, onError });

    await user.keyboard('{Escape}');

    await waitFor(() => expect(reportError).toHaveBeenCalledExactlyOnceWith(onErrorThrow));
    expect(onError).toHaveBeenCalledExactlyOnceWith(confirmError);
    expect(content).toHaveAttribute('data-state', 'open');
  });

  it('lets controller.close(value) and a closeOnChange change through a blocking guard', async () => {
    const user = userEvent.setup();
    const onResult = rs.fn();
    const confirm = rs.fn<Confirm>(() => false);
    const renderPage = (page: string) => (
      <OverlayProvider closeOnChange={page}>
        <Opener confirm={confirm} onResult={onResult} />
      </OverlayProvider>
    );
    const { rerender } = render(renderPage('a'));
    await user.click(screen.getByTestId('open'));
    await screen.findByTestId('guarded--content');
    await flushLayers();

    await user.click(screen.getByTestId('guarded-save'));

    await waitFor(() => expect(onResult).toHaveBeenCalledExactlyOnceWith('saved'));
    await waitFor(() => expect(screen.queryByTestId('guarded--content')).toBeNull());

    await user.click(screen.getByTestId('open'));
    await screen.findByTestId('guarded--content');
    await flushLayers();

    rerender(renderPage('b'));

    await waitFor(() => expect(screen.queryByTestId('guarded--content')).toBeNull());
    expect(onResult).toHaveBeenCalledTimes(2);
    expect(onResult).toHaveBeenLastCalledWith(undefined);
    expect(confirm).not.toHaveBeenCalled();
  });

  it("guards rootProps.onOpenChange(false) called from the overlay's own code", async () => {
    const confirm = rs.fn<Confirm>(() => false);
    const { user, onResult, content } = await openGuarded({ confirm });

    await user.click(screen.getByTestId('guarded-cancel'));
    await flushLayers();

    expect(confirm).toHaveBeenCalledOnce();
    expect(content).toHaveAttribute('data-state', 'open');
    expect(onResult).not.toHaveBeenCalled();
  });

  it('warns when two guards are active in one overlay, and each cleanup removes only its own', async () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    // The second guard asks `confirm`; the first one, without a confirm, ignores a dismissal.
    const confirm = rs.fn<Confirm>(() => false);
    const { user, content } = await openGuarded({ definition: TwoGuardsOverlay, confirm });
    expect(warn).toHaveBeenCalledExactlyOnceWith(TWO_GUARDS_WARNING);

    // The second guard registered last, so it guards.
    await user.keyboard('{Escape}');
    await waitFor(() => expect(confirm).toHaveBeenCalledTimes(1));

    // The first guard's cleanup leaves the second.
    await user.click(screen.getByTestId('toggle-first'));
    await user.keyboard('{Escape}');
    await waitFor(() => expect(confirm).toHaveBeenCalledTimes(2));

    // Mounted again, the first guard is the last registered: it ignores the dismissal.
    await user.click(screen.getByTestId('toggle-first'));
    expect(warn).toHaveBeenCalledTimes(2);
    await user.keyboard('{Escape}');
    await flushLayers();
    expect(confirm).toHaveBeenCalledTimes(2);

    // Its cleanup, while it guards, still removes only itself.
    await user.click(screen.getByTestId('toggle-first'));
    await user.keyboard('{Escape}');
    await waitFor(() => expect(confirm).toHaveBeenCalledTimes(3));
    expect(content).toHaveAttribute('data-state', 'open');
  });

  it('does nothing and warns outside a managed overlay', async () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    const user = userEvent.setup();
    const onOpenChange = rs.fn();
    // A router-owned dialog: not a managed overlay, so its own onOpenChange decides.
    const renderDialog = () => (
      <Dialog open onOpenChange={onOpenChange} data-testid='plain'>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit user</DialogTitle>
          </DialogHeader>
          <BlockingGuard />
        </DialogContent>
      </Dialog>
    );
    const { rerender } = render(renderDialog());
    await flushLayers();
    // Once per mount, not once per render.
    rerender(renderDialog());

    await user.keyboard('{Escape}');

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false));
    expect(warn).toHaveBeenCalledExactlyOnceWith(NO_OVERLAY_WARNING);
  });

  it('does nothing below an OverlayScope inside a managed overlay', async () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { user, onResult } = await openGuarded({ definition: ScopedGuardOverlay });

    await user.keyboard('{Escape}');

    await waitFor(() => expect(onResult).toHaveBeenCalledExactlyOnceWith(undefined));
    expect(warn).toHaveBeenCalledExactlyOnceWith(NO_OVERLAY_WARNING);
  });

  it('guards a framed panel', async () => {
    const confirm = rs.fn<Confirm>(() => false);
    const { user, onResult, content } = await openGuarded({
      definition: FramedGuardedOverlay,
      confirm,
    });
    await screen.findByTestId('panel-field');

    await user.keyboard('{Escape}');

    await waitFor(() => expect(confirm).toHaveBeenCalledOnce());
    await flushLayers();
    expect(content).toHaveAttribute('data-state', 'open');
    expect(onResult).not.toHaveBeenCalled();
  });
});
