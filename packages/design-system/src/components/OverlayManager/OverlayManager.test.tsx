import {
  Activity,
  createContext,
  lazy,
  type ReactNode,
  StrictMode,
  Suspense,
  useContext,
  useEffect,
  useLayoutEffect,
} from 'react';
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { Button } from '../Button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../Dialog';
import { Drawer, DrawerBody, DrawerContent } from '../Drawer';
import { createDeferred } from './__tests__/createDeferred';
import { defineOverlay } from './defineOverlay';
import { OverlayProvider } from './OverlayProvider';
import { OverlayScope } from './OverlayScope';
import { REMOVE_FALLBACK_MS } from './overlayStore';
import { EditUserOverlay } from './stories/overlays';
import type { OverlayProps } from './types';
import { useOverlay } from './useOverlay';

// zag registers a dismissable layer through raf / nextTick / setTimeout(0); give every one a turn.
const flushLayers = async () => {
  for (let i = 0; i < 10; i++) {
    await act(() => new Promise(resolve => setTimeout(resolve, 20)));
  }
};

/**
 * jsdom has no CSS animations, so an exit ends one frame after it starts. Make the matching nodes
 * "animate" out instead: their exit then waits for an `animationend`. zag caches computed styles
 * per node, so call this before they mount.
 */
const animateExit = (selector: string) => {
  const realGetComputedStyle = window.getComputedStyle.bind(window);
  rs.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) => {
    if (!element.matches(selector)) return realGetComputedStyle(element, pseudo);
    return {
      get animationName() {
        return element.getAttribute('data-state') === 'closed' ? 'exit' : 'enter';
      },
      animationDuration: '0.15s',
      display: 'block',
    } as unknown as CSSStyleDeclaration;
  });
};

const Marker = createContext('none');

interface ConfirmProps extends OverlayProps<boolean> {
  name: string;
}
const ConfirmDialog = ({ name, controller }: ConfirmProps) => {
  const marker = useContext(Marker);
  const handleConfirm = () => controller.close(true);
  return (
    <Dialog {...controller.rootProps} data-testid='confirm'>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            Delete {name}? ({marker})
          </DialogTitle>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button data-testid='confirm-cancel'>Cancel</Button>
          </DialogClose>
          <Button data-testid='confirm-ok' onClick={handleConfirm}>
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
const ConfirmOverlay = defineOverlay(async () => ConfirmDialog);

// Fixtures that close over a test-scope value live here: React Compiler moves a closure that
// captures nothing from its component to module scope, out of reach of the test's variables.
/** Called when a tracked overlay unmounts, which is when the provider drops its instance. */
const unmountSpy = rs.fn();
const TrackedConfirm = (props: ConfirmProps) => {
  useEffect(() => unmountSpy, []);
  return <ConfirmDialog {...props} />;
};
const TrackedOverlay = defineOverlay(async () => TrackedConfirm);

/** Passes only `open` and `onOpenChange` to its root, so the root never reports its exit. */
const NoExitConfirm = ({ controller }: ConfirmProps) => {
  useEffect(() => unmountSpy, []);
  const { open, onOpenChange } = controller.rootProps;
  const handleConfirm = () => controller.close(true);
  return (
    <Dialog open={open} onOpenChange={onOpenChange} data-testid='confirm'>
      <DialogContent>
        <DialogFooter>
          <Button data-testid='confirm-ok' onClick={handleConfirm}>
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
const NoExitOverlay = defineOverlay(async () => NoExitConfirm);

const InfoDialog = ({ controller }: OverlayProps) => (
  <Dialog {...controller.rootProps} data-testid='info'>
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Deleted</DialogTitle>
      </DialogHeader>
    </DialogContent>
  </Dialog>
);
const InfoOverlay = defineOverlay(async () => InfoDialog);

/** A managed Drawer with the confirm's payload and result, so `Opener` can open it. */
const PanelDrawer = ({ name, controller }: ConfirmProps) => {
  const handleDone = () => controller.close(true);
  return (
    <Drawer {...controller.rootProps} data-testid='panel'>
      <DrawerContent>
        <DrawerBody>
          {name}
          <Button data-testid='panel-done' onClick={handleDone}>
            Done
          </Button>
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
};
const PanelOverlay = defineOverlay(async () => PanelDrawer);

/** A managed Drawer that closes itself once the confirm it opens is confirmed, like the stories' edit drawer. */
const DeletingDrawer = ({ name, controller }: ConfirmProps) => {
  const confirm = useOverlay(ConfirmOverlay);
  const handleDelete = async () => {
    if (await confirm.open({ name })) controller.close(true);
  };
  return (
    <Drawer {...controller.rootProps} data-testid='panel'>
      <DrawerContent>
        <DrawerBody>
          <Button data-testid='panel-delete' onClick={handleDelete}>
            Delete
          </Button>
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
};
const DeletingDrawerOverlay = defineOverlay(async () => DeletingDrawer);

/** Breaks the contract: it never renders its root, so nothing can dismiss it or report its exit. */
const NoRootConfirm = (_: ConfirmProps) => {
  useEffect(() => unmountSpy, []);
  return <span data-testid='no-root' />;
};
const NoRootOverlay = defineOverlay(async () => NoRootConfirm);

const chunkError = new Error('chunk');
/** A confirm whose code never loads. */
const FailingOverlay = defineOverlay(async (): Promise<typeof ConfirmDialog> => {
  throw chunkError;
});

interface OpenerProps {
  name?: string;
  onResult: (result?: boolean) => void;
  /** A variant of ConfirmOverlay, for the tests that need one. */
  definition?: typeof ConfirmOverlay;
}
const Opener = ({ name = 'Jane', onResult, definition = ConfirmOverlay }: OpenerProps) => {
  const confirm = useOverlay(definition);
  const handleClick = async () => onResult(await confirm.open({ name }));
  return (
    <Button data-testid='open' onClick={handleClick}>
      Open
    </Button>
  );
};

/** Opens the confirm and waits until its content is on screen. */
const openConfirm = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByTestId('open'));
  return screen.findByTestId('confirm--content');
};

describe('OverlayProvider and useOverlay', () => {
  // Before each test, not after: RTL's cleanup unmounts the last tree after this file's afterEach.
  beforeEach(() => {
    unmountSpy.mockClear();
  });

  afterEach(() => {
    rs.useRealTimers();
    rs.restoreAllMocks();
  });

  it('opens the overlay with its payload and resolves the value passed to close', async () => {
    const user = userEvent.setup();
    const onResult = rs.fn();
    render(
      <OverlayProvider>
        <Opener onResult={onResult} />
      </OverlayProvider>,
    );

    await user.click(screen.getByTestId('open'));
    expect(await screen.findByTestId('confirm--title')).toHaveTextContent('Delete Jane? (none)');
    await user.click(screen.getByTestId('confirm-ok'));

    await waitFor(() => expect(onResult).toHaveBeenCalledExactlyOnceWith(true));
    await waitFor(() => expect(screen.queryByTestId('confirm--content')).toBeNull());
  });

  it.each([
    ['Escape', (user: ReturnType<typeof userEvent.setup>) => user.keyboard('{Escape}')],
    [
      'DialogClose',
      (user: ReturnType<typeof userEvent.setup>) =>
        user.click(screen.getByTestId('confirm-cancel')),
    ],
  ])(
    'resolves undefined when the user dismisses with %s, then plays the exit',
    async (_, dismiss) => {
      animateExit('[data-testid="confirm--content"]');
      const user = userEvent.setup();
      const onResult = rs.fn();
      render(
        <OverlayProvider>
          <Opener onResult={onResult} />
        </OverlayProvider>,
      );

      const content = await openConfirm(user);
      await flushLayers();
      await dismiss(user);

      await waitFor(() => expect(onResult).toHaveBeenCalledExactlyOnceWith(undefined));
      await flushLayers();
      expect(content).toHaveAttribute('data-state', 'closed');
      expect(content).toBeInTheDocument();
      fireEvent.animationEnd(content);
      await waitFor(() => expect(screen.queryByTestId('confirm--content')).toBeNull());
    },
  );

  it('keeps the payload and content while the overlay animates out', async () => {
    animateExit('[data-testid="confirm--content"]');
    const user = userEvent.setup();
    render(
      <OverlayProvider>
        <Opener onResult={rs.fn()} />
      </OverlayProvider>,
    );
    await openConfirm(user);

    // zag applies a close one microtask later, so the click must be awaited.
    await user.click(screen.getByTestId('confirm-ok'));

    const content = screen.getByTestId('confirm--content');
    expect(screen.getByTestId('confirm--title')).toHaveTextContent('Delete Jane? (none)');
    expect(content).toHaveAttribute('data-state', 'closed');
    // zag starts tracking the exit animation one frame after the close; an earlier end is lost.
    await flushLayers();
    expect(content).toBeInTheDocument();
    fireEvent.animationEnd(content);
    await waitFor(() => expect(screen.queryByTestId('confirm--content')).toBeNull());
  });

  it('removes the instance on onExitComplete, not on the fallback timer', async () => {
    const user = userEvent.setup();
    render(
      <OverlayProvider>
        <Opener definition={TrackedOverlay} onResult={rs.fn()} />
      </OverlayProvider>,
    );
    await openConfirm(user);
    await flushLayers();

    rs.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    fireEvent.click(screen.getByTestId('confirm-ok'));
    // The close put its fallback timer on the fake clock, and useRealTimers discards that clock:
    // the fallback can never fire. (RTL's waitFor cannot run under a faked setTimeout.)
    rs.useRealTimers();

    await waitFor(() => expect(unmountSpy).toHaveBeenCalled());
  });

  it('does not warn when the root reports its exit', async () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    const user = userEvent.setup();
    render(
      <OverlayProvider>
        <Opener definition={TrackedOverlay} onResult={rs.fn()} />
      </OverlayProvider>,
    );
    await openConfirm(user);
    await flushLayers();

    rs.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    fireEvent.click(screen.getByTestId('confirm-ok'));
    // zag ends the exit on animation frames, which stay real; the fallback waits on the fake clock.
    for (let frame = 0; frame < 5 && !unmountSpy.mock.calls.length; frame++) {
      await act(() => new Promise(resolve => requestAnimationFrame(resolve)));
    }
    expect(unmountSpy).toHaveBeenCalled();
    act(() => rs.advanceTimersByTime(REMOVE_FALLBACK_MS));

    expect(warn).not.toHaveBeenCalled();
  });

  it('warns once per component when the fallback removes a closed instance', async () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    const user = userEvent.setup();
    render(
      <OverlayProvider>
        <Opener definition={NoExitOverlay} onResult={rs.fn()} />
      </OverlayProvider>,
    );
    const confirmAndWaitOutTheFallback = async () => {
      await openConfirm(user);
      await flushLayers();
      rs.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      fireEvent.click(screen.getByTestId('confirm-ok'));
      act(() => rs.advanceTimersByTime(REMOVE_FALLBACK_MS));
      rs.useRealTimers();
    };

    await confirmAndWaitOutTheFallback();
    await confirmAndWaitOutTheFallback();

    expect(unmountSpy).toHaveBeenCalledTimes(2);
    expect(warn).toHaveBeenCalledExactlyOnceWith(
      "[OverlayManager] NoExitConfirm was removed by the 1 s fallback, not by its root's exit. Spread controller.rootProps onto its one Dialog or Drawer root, and keep that root from the first render to the last, with nothing that suspends above it; your own onExitComplete must call controller.rootProps.onExitComplete() too. A stalled exit animation also ends here.",
    );
  });

  it('keeps an overlay without a root pending until closeOnChange changes, then drops it', async () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    const user = userEvent.setup();
    const onResult = rs.fn();
    const Page = ({ pageKey }: { pageKey: string }) => (
      <OverlayProvider closeOnChange={pageKey}>
        <Opener definition={NoRootOverlay} onResult={onResult} />
      </OverlayProvider>
    );
    const { rerender } = render(<Page pageKey='users' />);
    await user.click(screen.getByTestId('open'));
    await screen.findByTestId('no-root');
    await flushLayers();
    expect(onResult).not.toHaveBeenCalled();

    rs.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    rerender(<Page pageKey='roles' />);
    await act(async () => undefined);
    expect(onResult).toHaveBeenCalledExactlyOnceWith(undefined);
    expect(unmountSpy).not.toHaveBeenCalled();
    act(() => rs.advanceTimersByTime(REMOVE_FALLBACK_MS));

    expect(unmountSpy).toHaveBeenCalled();
    expect(warn).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining('NoRootConfirm was removed by the 1 s fallback'),
    );
  });

  it('drops the instance after the fallback when the root does not forward onExitComplete', async () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    const user = userEvent.setup();
    render(
      <OverlayProvider>
        <Opener definition={NoExitOverlay} onResult={rs.fn()} />
      </OverlayProvider>,
    );
    await openConfirm(user);
    await flushLayers();

    rs.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    fireEvent.click(screen.getByTestId('confirm-ok'));
    expect(unmountSpy).not.toHaveBeenCalled();
    act(() => rs.advanceTimersByTime(REMOVE_FALLBACK_MS));

    expect(unmountSpy).toHaveBeenCalled();
    expect(warn).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining('NoExitConfirm was removed by the 1 s fallback'),
    );
  });

  it('an overlay that suspends above its root delays only itself', async () => {
    const user = userEvent.setup();
    const gate = createDeferred<{ default: typeof ConfirmDialog }>();
    const LazyOverlay = defineOverlay(
      async () => lazy(() => gate.promise) as unknown as typeof ConfirmDialog,
    );
    render(
      <Suspense fallback={<span data-testid='outer-fallback' />}>
        <span data-testid='page' />
        <OverlayProvider>
          <Opener definition={LazyOverlay} onResult={rs.fn()} />
        </OverlayProvider>
      </Suspense>,
    );

    await user.click(screen.getByTestId('open'));
    await flushLayers();
    expect(screen.queryByTestId('outer-fallback')).toBeNull();
    expect(screen.getByTestId('page')).toBeVisible();
    expect(screen.queryByTestId('confirm--content')).toBeNull();

    await act(async () => gate.resolve({ default: ConfirmDialog }));

    expect(await screen.findByTestId('confirm--content')).toBeInTheDocument();
    expect(screen.queryByTestId('outer-fallback')).toBeNull();
    expect(screen.getByTestId('page')).toBeVisible();
  });

  it('keeps open overlays when a Suspense boundary above the provider re-suspends', async () => {
    const user = userEvent.setup();
    const onResult = rs.fn();
    const section = createDeferred<{ default: () => ReactNode }>();
    const LazySection = lazy(() => section.promise);
    const Page = ({ show }: { show: boolean }) => (
      <Suspense fallback={<span data-testid='outer-fallback' />}>
        <OverlayProvider>
          <Opener onResult={onResult} />
          {show && <LazySection />}
        </OverlayProvider>
      </Suspense>
    );
    const { rerender } = render(<Page show={false} />);
    await openConfirm(user);
    await flushLayers();

    rerender(<Page show />);
    expect(await screen.findByTestId('outer-fallback')).toBeInTheDocument();
    await flushLayers();
    expect(onResult).not.toHaveBeenCalled();

    await act(async () => section.resolve({ default: () => <span data-testid='section' /> }));
    expect(await screen.findByTestId('section')).toBeInTheDocument();
    expect(screen.getByTestId('confirm--content')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('confirm-ok'));
    await waitFor(() => expect(onResult).toHaveBeenCalledExactlyOnceWith(true));
  });

  // StrictMode replays the effects of a subtree that a Suspense boundary reveals again, including
  // the provider's passive cleanup. The body scroll lock is not asserted: a plain Dialog can leak it
  // after a Suspense hide and reveal, which is a separate bug.
  it('keeps open overlays when a Suspense boundary above the provider re-suspends under StrictMode', async () => {
    const user = userEvent.setup();
    const onResult = rs.fn();
    const section = createDeferred<{ default: () => ReactNode }>();
    const LazySection = lazy(() => section.promise);
    const Page = ({ show }: { show: boolean }) => (
      <StrictMode>
        <Suspense fallback={<span data-testid='outer-fallback' />}>
          <OverlayProvider>
            <Opener definition={PanelOverlay} onResult={onResult} />
            {show && <LazySection />}
          </OverlayProvider>
        </Suspense>
      </StrictMode>
    );
    const { rerender } = render(<Page show={false} />);
    await user.click(screen.getByTestId('open'));
    await screen.findByTestId('panel--content');
    await flushLayers();

    rerender(<Page show />);
    expect(await screen.findByTestId('outer-fallback')).toBeInTheDocument();
    await flushLayers();

    await act(async () => section.resolve({ default: () => <span data-testid='section' /> }));
    expect(await screen.findByTestId('section')).toBeInTheDocument();
    await flushLayers();
    expect(screen.getByTestId('panel--content')).toBeInTheDocument();
    expect(onResult).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('panel-done'));
    await waitFor(() => expect(onResult).toHaveBeenCalledExactlyOnceWith(true));
  });

  it('reports a render error, settles undefined and keeps other overlays open', async () => {
    rs.spyOn(console, 'error').mockImplementation(() => undefined);
    const user = userEvent.setup();
    const onError = rs.fn();
    const onBoomResult = rs.fn();
    const boom = new Error('boom');
    const BoomDialog = (_: OverlayProps): ReactNode => {
      throw boom;
    };
    const BoomOverlay = defineOverlay(async () => BoomDialog);
    const BoomOpener = () => {
      const overlay = useOverlay(BoomOverlay);
      const handleClick = async () => onBoomResult(await overlay.open());
      return (
        <Button data-testid='open-boom' onClick={handleClick}>
          Boom
        </Button>
      );
    };
    render(
      <OverlayProvider onError={onError}>
        <Opener onResult={rs.fn()} />
        <BoomOpener />
      </OverlayProvider>,
    );
    await openConfirm(user);
    await flushLayers();

    // A click only: user.click would also press the pointer outside the modal confirm and dismiss it.
    await act(async () => {
      fireEvent.click(screen.getByTestId('open-boom'));
    });

    await waitFor(() => expect(onBoomResult).toHaveBeenCalledExactlyOnceWith(undefined));
    expect(onError).toHaveBeenCalledExactlyOnceWith(boom);
    await flushLayers();
    expect(screen.getByTestId('confirm--content')).toHaveAttribute('data-state', 'open');
  });

  it('resolves the original caller after the opener unmounts', async () => {
    const user = userEvent.setup();
    const onResult = rs.fn();
    const { rerender } = render(
      <OverlayProvider>
        <Opener onResult={onResult} />
      </OverlayProvider>,
    );
    await openConfirm(user);

    rerender(<OverlayProvider>{null}</OverlayProvider>);
    await user.click(screen.getByTestId('confirm-ok'));

    await waitFor(() => expect(onResult).toHaveBeenCalledExactlyOnceWith(true));
  });

  it('settles open overlays undefined when the provider unmounts', async () => {
    const user = userEvent.setup();
    const onResult = rs.fn();
    const { unmount } = render(
      <OverlayProvider>
        <Opener onResult={onResult} />
      </OverlayProvider>,
    );
    await openConfirm(user);

    unmount();

    await waitFor(() => expect(onResult).toHaveBeenCalledExactlyOnceWith(undefined));
  });

  it('opens a chained overlay while the first is still exiting', async () => {
    animateExit('[data-testid="confirm--content"]');
    const user = userEvent.setup();
    const ChainOpener = () => {
      const confirm = useOverlay(ConfirmOverlay);
      const info = useOverlay(InfoOverlay);
      const handleClick = async () => {
        if (await confirm.open({ name: 'Jane' })) await info.open();
      };
      return (
        <Button data-testid='open' onClick={handleClick}>
          Open
        </Button>
      );
    };
    render(
      <OverlayProvider>
        <ChainOpener />
      </OverlayProvider>,
    );
    await openConfirm(user);

    await user.click(screen.getByTestId('confirm-ok'));

    expect(await screen.findByTestId('info--content')).toBeInTheDocument();
    const closing = screen.getByTestId('confirm--content');
    expect(closing).toHaveAttribute('data-state', 'closed');
    await flushLayers();
    fireEvent.animationEnd(closing);
    await waitFor(() => expect(screen.queryByTestId('confirm--content')).toBeNull());
    expect(screen.getByTestId('info--content')).toBeInTheDocument();
  });

  it('keeps the original payload when the opener re-renders', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <OverlayProvider>
        <Opener onResult={rs.fn()} />
      </OverlayProvider>,
    );
    await openConfirm(user);

    rerender(
      <OverlayProvider>
        <Opener name='John' onResult={rs.fn()} />
      </OverlayProvider>,
    );

    expect(screen.getByTestId('confirm--title')).toHaveTextContent('Delete Jane? (none)');
  });

  it('opens in the nearest provider', async () => {
    const user = userEvent.setup();
    render(
      <OverlayProvider>
        <Marker.Provider value='app'>
          <OverlayProvider>
            <Opener onResult={rs.fn()} />
          </OverlayProvider>
        </Marker.Provider>
      </OverlayProvider>,
    );

    await openConfirm(user);

    expect(screen.getByTestId('confirm--title')).toHaveTextContent('Delete Jane? (app)');
  });

  it('falls through to an outer provider when the subtree has none', async () => {
    const user = userEvent.setup();
    render(
      <OverlayProvider>
        <Marker.Provider value='page'>
          <Opener onResult={rs.fn()} />
        </Marker.Provider>
      </OverlayProvider>,
    );

    await openConfirm(user);

    expect(screen.getByTestId('confirm--title')).toHaveTextContent('Delete Jane? (none)');
  });

  it("reports through the enclosing provider's onError when a nested provider has none", async () => {
    const user = userEvent.setup();
    const onError = rs.fn();
    const onResult = rs.fn();
    render(
      <OverlayProvider onError={onError}>
        <OverlayProvider>
          <Opener definition={FailingOverlay} onResult={onResult} />
        </OverlayProvider>
      </OverlayProvider>,
    );

    await user.click(screen.getByTestId('open'));

    await waitFor(() => expect(onResult).toHaveBeenCalledExactlyOnceWith(undefined));
    expect(onError).toHaveBeenCalledExactlyOnceWith(chunkError);
  });

  it('throws when useOverlay has no provider', () => {
    rs.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(() => render(<Opener onResult={rs.fn()} />)).toThrow(
      /^useOverlay must be used inside an <OverlayProvider>$/,
    );
  });

  // React Compiler's memo, pinned: an effect that depends on the result does not re-run.
  it('returns the same object across re-renders', () => {
    const { result, rerender } = renderHook(() => useOverlay(ConfirmOverlay), {
      wrapper: OverlayProvider,
    });
    const first = result.current;

    rerender();

    expect(result.current).toBe(first);
    expect(result.current.open).toBe(first.open);
  });

  it('keeps an overlay that a child opens from its mount effect under StrictMode', async () => {
    const OpenOnMount = () => {
      const confirm = useOverlay(ConfirmOverlay);
      useEffect(() => {
        confirm.open({ name: 'Jane' });
      }, [confirm]);
      return null;
    };
    render(
      <StrictMode>
        <OverlayProvider>
          <OpenOnMount />
        </OverlayProvider>
      </StrictMode>,
    );

    await flushLayers();

    expect(screen.getByTestId('confirm--content')).toBeInTheDocument();
  });

  it('keeps an overlay that a child opens from its layout effect under StrictMode', async () => {
    const OpenOnLayout = () => {
      const confirm = useOverlay(ConfirmOverlay);
      useLayoutEffect(() => {
        confirm.open({ name: 'Jane' });
      }, [confirm]);
      return null;
    };
    render(
      <StrictMode>
        <OverlayProvider>
          <OpenOnLayout />
        </OverlayProvider>
      </StrictMode>,
    );

    await flushLayers();

    expect(screen.getByTestId('confirm--content')).toBeInTheDocument();
  });

  it('cleans up the focus trap, scroll lock and inert markers under StrictMode', async () => {
    const user = userEvent.setup();
    render(
      <StrictMode>
        <OverlayProvider>
          <Opener onResult={rs.fn()} />
        </OverlayProvider>
      </StrictMode>,
    );
    await openConfirm(user);
    await flushLayers();
    // A root that reported an exit while open would drop the instance.
    expect(screen.getByTestId('confirm--content')).toHaveAttribute('data-state', 'open');

    await user.click(screen.getByTestId('confirm-ok'));
    await waitFor(() => expect(screen.queryByTestId('confirm--content')).toBeNull());
    await flushLayers();

    expect(document.body).not.toHaveAttribute('data-scroll-lock');
    expect(document.body).not.toHaveAttribute('data-inert');
    expect(document.body.style.overflow).toBe('');
    expect(document.body.style.pointerEvents).toBe('');
    expect(document.querySelector('[data-aria-hidden], [data-inerted]')).toBeNull();
    await waitFor(() => expect(screen.getByTestId('open')).toHaveFocus());
  });

  it('releases the scroll lock when an Activity above the provider hides and reveals it', async () => {
    const user = userEvent.setup();
    const onResult = rs.fn();
    // One element for every render: a stable provider element bails out on the reveal, as an
    // Activity around an outlet or a memoized subtree does.
    const app = (
      <OverlayProvider>
        <Opener onResult={onResult} />
      </OverlayProvider>
    );
    const { rerender } = render(<Activity mode='visible'>{app}</Activity>);
    await openConfirm(user);
    await flushLayers();

    rerender(<Activity mode='hidden'>{app}</Activity>);
    await flushLayers();
    rerender(<Activity mode='visible'>{app}</Activity>);
    await flushLayers();

    // The documented limit: the hide drops the open overlays.
    expect(onResult).toHaveBeenCalledExactlyOnceWith(undefined);
    expect(screen.queryByTestId('confirm--content')).toBeNull();
    expect(document.body).not.toHaveAttribute('data-scroll-lock');
    expect(document.body.style.overflow).toBe('');
  });

  it('preloads the definition of a useOverlay inside a managed overlay when it mounts', async () => {
    const user = userEvent.setup();
    // Never resolves: only the start of the load is observed.
    const loadInner = rs.fn(() => new Promise<typeof InfoDialog>(() => undefined));
    const InnerOverlay = defineOverlay(loadInner);
    const OuterConfirm = (props: ConfirmProps) => {
      useOverlay(InnerOverlay);
      return <ConfirmDialog {...props} />;
    };
    const OuterOverlay = defineOverlay(async () => OuterConfirm);
    render(
      <OverlayProvider>
        <Opener definition={OuterOverlay} onResult={rs.fn()} />
      </OverlayProvider>,
    );

    await openConfirm(user);

    expect(loadInner).toHaveBeenCalledTimes(1);
  });

  it('does not preload outside a managed overlay', async () => {
    const load = rs.fn(async () => ConfirmDialog);
    const LazyConfirm = defineOverlay(load);
    render(
      <OverlayProvider>
        <Opener definition={LazyConfirm} onResult={rs.fn()} />
      </OverlayProvider>,
    );

    await flushLayers();

    expect(load).not.toHaveBeenCalled();
  });

  it('shares one load between preload() and open(), and shows the overlay once it resolves', async () => {
    const user = userEvent.setup();
    const code = createDeferred<typeof ConfirmDialog>();
    const load = rs.fn(() => code.promise);
    const SlowOverlay = defineOverlay(load);
    const onPreloaded = rs.fn();
    render(
      <OverlayProvider>
        <Opener definition={SlowOverlay} onResult={rs.fn()} />
      </OverlayProvider>,
    );

    SlowOverlay.preload().then(onPreloaded);
    await user.click(screen.getByTestId('open'));
    await flushLayers();
    expect(screen.queryByTestId('confirm--content')).toBeNull();
    expect(onPreloaded).not.toHaveBeenCalled();

    await act(async () => code.resolve(ConfirmDialog));

    expect(await screen.findByTestId('confirm--content')).toBeInTheDocument();
    expect(onPreloaded).toHaveBeenCalledExactlyOnceWith(undefined);
    expect(load).toHaveBeenCalledOnce();
  });

  it('returns focus to the opener when a confirm closes the drawer that opened it', async () => {
    animateExit('[data-testid="panel--content"], [data-testid="confirm--content"]');
    const user = userEvent.setup();
    render(
      <OverlayProvider>
        <Opener definition={DeletingDrawerOverlay} onResult={rs.fn()} />
      </OverlayProvider>,
    );
    await user.click(screen.getByTestId('open'));
    const panel = await screen.findByTestId('panel--content');
    await flushLayers();
    await user.click(screen.getByTestId('panel-delete'));
    const confirm = await screen.findByTestId('confirm--content');
    await flushLayers();

    // A browser click, outside act(): act() commits the confirm's close before the drawer's
    // close runs, which hides the order the two closes land in.
    const actEnvironment = Reflect.get(globalThis, 'IS_REACT_ACT_ENVIRONMENT');
    Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', false);
    try {
      screen.getByTestId('confirm-ok').click();
      await waitFor(() => expect(panel).toHaveAttribute('data-state', 'closed'));
      await flushLayers();
    } finally {
      Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', actEnvironment);
    }
    fireEvent.animationEnd(confirm);
    fireEvent.animationEnd(panel);

    await waitFor(() => expect(screen.queryByTestId('panel--content')).toBeNull());
    await waitFor(() => expect(screen.getByTestId('open')).toHaveFocus());
  });

  it('closes a managed dialog when its drawer closes from outside, through a nested provider', async () => {
    const user = userEvent.setup();
    const onResult = rs.fn();
    const Detail = ({ open }: { open: boolean }) => (
      <Drawer open={open} data-testid='detail'>
        <DrawerContent>
          <OverlayProvider>
            <DrawerBody>
              <Opener onResult={onResult} />
            </DrawerBody>
          </OverlayProvider>
        </DrawerContent>
      </Drawer>
    );
    const { rerender } = render(<Detail open />);
    await flushLayers();
    await openConfirm(user);
    await flushLayers();

    rerender(<Detail open={false} />);

    await waitFor(() => expect(screen.queryByTestId('confirm--content')).toBeNull());
    await waitFor(() => expect(onResult).toHaveBeenCalledExactlyOnceWith(undefined));
  });

  it('leaves the dialog open when it was opened through the app-level provider', async () => {
    const user = userEvent.setup();
    const onResult = rs.fn();
    const Detail = ({ open }: { open: boolean }) => (
      <OverlayProvider>
        <Drawer open={open} data-testid='detail'>
          <DrawerContent>
            <DrawerBody>
              <Opener onResult={onResult} />
            </DrawerBody>
          </DrawerContent>
        </Drawer>
      </OverlayProvider>
    );
    const { rerender } = render(<Detail open />);
    await flushLayers();
    await openConfirm(user);
    await flushLayers();

    rerender(<Detail open={false} />);
    await flushLayers();

    // The documented limit: an app-level overlay is no React descendant of the drawer.
    expect(screen.queryByTestId('detail--content')).toBeNull();
    expect(screen.getByTestId('confirm--content')).toHaveAttribute('data-state', 'open');
    expect(onResult).not.toHaveBeenCalled();
  });
});

describe('closeOnChange', () => {
  it('closes open overlays when closeOnChange changes', async () => {
    const user = userEvent.setup();
    const onResult = rs.fn();
    const { rerender } = render(
      <OverlayProvider closeOnChange='/users'>
        <Opener onResult={onResult} />
      </OverlayProvider>,
    );
    await openConfirm(user);
    await flushLayers();

    rerender(
      <OverlayProvider closeOnChange='/roles'>
        <Opener onResult={onResult} />
      </OverlayProvider>,
    );

    await waitFor(() => expect(screen.queryByTestId('confirm--content')).toBeNull());
    await waitFor(() => expect(onResult).toHaveBeenCalledExactlyOnceWith(undefined));
  });

  it("closes the old page's overlay and keeps the one the new page opens from its mount effect", async () => {
    const user = userEvent.setup();
    const onResult = rs.fn();
    const PageA = () => (
      <div data-testid='page-a'>
        <Opener onResult={onResult} />
      </div>
    );
    const PageB = () => {
      const info = useOverlay(InfoOverlay);
      useEffect(() => {
        info.open();
      }, [info]);
      return <span data-testid='page-b' />;
    };
    const App = ({ page }: { page: 'a' | 'b' }) => (
      <OverlayProvider closeOnChange={page}>{page === 'b' ? <PageB /> : <PageA />}</OverlayProvider>
    );
    const { rerender } = render(<App page='a' />);
    expect(screen.getByTestId('page-a')).toBeInTheDocument();
    await openConfirm(user);
    await flushLayers();

    rerender(<App page='b' />);
    await flushLayers();

    expect(screen.queryByTestId('page-a')).toBeNull();
    expect(screen.getByTestId('page-b')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByTestId('confirm--content')).toBeNull());
    expect(onResult).toHaveBeenCalledExactlyOnceWith(undefined);
    expect(screen.getByTestId('info--content')).toHaveAttribute('data-state', 'open');
  });

  // Smoke test: StrictMode replays the provider's effects at mount, before anything is open, so
  // this cannot catch a missing same-key guard. That is pinned by overlayStore.test.ts
  // ('setCloseKey records the first key and ignores an unchanged one') and by the Suspense
  // re-suspend tests above.
  it('does not close overlays on the StrictMode effect replay', async () => {
    const user = userEvent.setup();
    const onResult = rs.fn();
    render(
      <StrictMode>
        <OverlayProvider closeOnChange='a'>
          <Opener onResult={onResult} />
        </OverlayProvider>
      </StrictMode>,
    );
    await openConfirm(user);
    await flushLayers();

    expect(screen.getByTestId('confirm--content')).toHaveAttribute('data-state', 'open');
    expect(onResult).not.toHaveBeenCalled();
  });

  it('drops an overlay still loading when closeOnChange changes', async () => {
    const user = userEvent.setup();
    const onResult = rs.fn();
    const code = createDeferred<typeof ConfirmDialog>();
    const SlowOverlay = defineOverlay(() => code.promise);
    const { rerender } = render(
      <OverlayProvider closeOnChange='/users'>
        <Opener definition={SlowOverlay} onResult={onResult} />
      </OverlayProvider>,
    );
    await user.click(screen.getByTestId('open'));

    rerender(
      <OverlayProvider closeOnChange='/roles'>
        <Opener definition={SlowOverlay} onResult={onResult} />
      </OverlayProvider>,
    );
    await act(async () => code.resolve(ConfirmDialog));
    await flushLayers();

    expect(screen.queryByTestId('confirm--content')).toBeNull();
    await waitFor(() => expect(onResult).toHaveBeenCalledExactlyOnceWith(undefined));
  });
});

describe('OverlayScope', () => {
  afterEach(() => {
    rs.unstubAllGlobals();
    rs.restoreAllMocks();
  });

  it('useOverlay below an OverlayScope throws inside an OverlayProvider', () => {
    rs.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(() =>
      render(
        <OverlayProvider>
          <OverlayScope>
            <Opener onResult={rs.fn()} />
          </OverlayScope>
        </OverlayProvider>,
      ),
    ).toThrow(/^useOverlay must be used inside an <OverlayProvider>$/);
  });

  it('an OverlayProvider inside an OverlayScope opens its overlays', async () => {
    const user = userEvent.setup();
    const onResult = rs.fn();
    render(
      <OverlayProvider>
        <OverlayScope>
          <Marker.Provider value='remote'>
            <OverlayProvider>
              <Opener onResult={onResult} />
            </OverlayProvider>
          </Marker.Provider>
        </OverlayScope>
      </OverlayProvider>,
    );

    await openConfirm(user);
    expect(screen.getByTestId('confirm--title')).toHaveTextContent('Delete Jane? (remote)');
    await user.click(screen.getByTestId('confirm-ok'));

    await waitFor(() => expect(onResult).toHaveBeenCalledExactlyOnceWith(true));
  });

  it("a provider inside an OverlayScope does not report to the host provider's onError", async () => {
    const user = userEvent.setup();
    const hostOnError = rs.fn();
    const reportError = rs.fn();
    rs.stubGlobal('reportError', reportError);
    const onResult = rs.fn();
    render(
      <OverlayProvider onError={hostOnError}>
        <OverlayScope>
          <OverlayProvider>
            <Opener definition={FailingOverlay} onResult={onResult} />
          </OverlayProvider>
        </OverlayScope>
      </OverlayProvider>,
    );

    await user.click(screen.getByTestId('open'));

    await waitFor(() => expect(onResult).toHaveBeenCalledExactlyOnceWith(undefined));
    expect(reportError).toHaveBeenCalledExactlyOnceWith(chunkError);
    expect(hostOnError).not.toHaveBeenCalled();
  });

  it('a useOverlay inside an OverlayScope inside a managed overlay does not preload', async () => {
    const user = userEvent.setup();
    const loadInner = rs.fn(() => new Promise<typeof InfoDialog>(() => undefined));
    const InnerOverlay = defineOverlay(loadInner);
    const RemoteWidget = () => {
      useOverlay(InnerOverlay);
      return null;
    };
    // An embedded remote inside a managed dialog, with its own provider.
    const HostDialog = ({ controller }: ConfirmProps) => (
      <Dialog {...controller.rootProps} data-testid='confirm'>
        <DialogContent>
          <OverlayScope>
            <OverlayProvider>
              <RemoteWidget />
            </OverlayProvider>
          </OverlayScope>
        </DialogContent>
      </Dialog>
    );
    const HostOverlay = defineOverlay(async () => HostDialog);
    render(
      <OverlayProvider>
        <Opener definition={HostOverlay} onResult={rs.fn()} />
      </OverlayProvider>,
    );

    await openConfirm(user);
    await flushLayers();

    expect(loadInner).not.toHaveBeenCalled();
  });
});

/** Opens the stories' edit drawer, whose unsaved-changes guard follows `docs/usage.md`. */
const EditUserOpener = ({ onResult }: { onResult: (savedName?: string) => void }) => {
  const editUser = useOverlay(EditUserOverlay);
  const handleClick = async () => onResult(await editUser.open({ userName: 'Jane Cooper' }));
  return (
    <Button data-testid='open-edit-user' onClick={handleClick}>
      Edit Jane Cooper
    </Button>
  );
};

describe("the stories' unsaved-changes guard", () => {
  // The story drawer's save request takes 800 ms.
  const saveTimeout = { timeout: 3000 };

  /** Opens the drawer and edits the name; returns the spy that gets what `open()` resolves. */
  const openAndEdit = async (user: ReturnType<typeof userEvent.setup>) => {
    const onResult = rs.fn();
    render(
      <OverlayProvider>
        <EditUserOpener onResult={onResult} />
      </OverlayProvider>,
    );
    await user.click(screen.getByTestId('open-edit-user'));
    await screen.findByTestId('edit-user--content');
    await flushLayers();
    await user.type(screen.getByTestId('edit-user-name'), '-Smith');
    return onResult;
  };

  /** Presses Escape over the dirty drawer, which opens the guard. */
  const openGuard = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.keyboard('{Escape}');
    await screen.findByTestId('unsaved-changes--content');
    await flushLayers();
  };

  it.each([
    ['Leave without saving', undefined, 'unsaved-changes-leave'],
    ['Save changes', 'Jane Cooper-Smith', 'unsaved-changes-save'],
  ])('%s in the guard closes the drawer with %s', async (_, savedName, button) => {
    const user = userEvent.setup();
    const onResult = await openAndEdit(user);
    await openGuard(user);

    await user.click(screen.getByTestId(button));

    await waitFor(() => expect(onResult).toHaveBeenCalledExactlyOnceWith(savedName), saveTimeout);
    await waitFor(() => expect(screen.queryByTestId('edit-user--content')).toBeNull());
  });

  it("ignores close requests while the guard's Save changes runs the save", async () => {
    const user = userEvent.setup();
    const onResult = await openAndEdit(user);
    await openGuard(user);
    await user.click(screen.getByTestId('unsaved-changes-save'));
    await waitFor(() => expect(screen.queryByTestId('unsaved-changes--content')).toBeNull());

    await user.keyboard('{Escape}');

    await waitFor(
      () => expect(onResult).toHaveBeenCalledExactlyOnceWith('Jane Cooper-Smith'),
      saveTimeout,
    );
    await waitFor(() => expect(screen.queryByTestId('edit-user--content')).toBeNull());
    expect(screen.queryByTestId('unsaved-changes--content')).toBeNull();
  });

  it("ignores close requests while the drawer's own Save changes runs", async () => {
    const user = userEvent.setup();
    const onResult = await openAndEdit(user);
    await user.click(screen.getByTestId('edit-user-save'));

    await user.keyboard('{Escape}');

    await waitFor(
      () => expect(onResult).toHaveBeenCalledExactlyOnceWith('Jane Cooper-Smith'),
      saveTimeout,
    );
    await waitFor(() => expect(screen.queryByTestId('edit-user--content')).toBeNull());
    expect(screen.queryByTestId('unsaved-changes--content')).toBeNull();
  });
});
