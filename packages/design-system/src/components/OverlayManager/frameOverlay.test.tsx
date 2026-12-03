import { type ComponentType, StrictMode, useEffect, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { Button } from '../Button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../Dialog';
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerSkeleton,
  DrawerTitle,
} from '../Drawer';
import { animateExit, createDeferredLoad, flushLayers } from './__tests__/overlayTestUtils';
import { defineOverlay, type InternalOverlayDefinition } from './defineOverlay';
import { OverlayProvider } from './OverlayProvider';
import type { OverlayDefinition, OverlayFrameProps, OverlayProps } from './types';
import { useOverlay } from './useOverlay';

interface EditProps extends OverlayProps<string> {
  name: string;
}

/** The panel: header, body and footer, and no root. */
const EditPanel = ({ name, controller }: EditProps) => {
  const handleSave = () => controller.close(`saved ${name}`);
  return (
    <>
      <DrawerHeader>
        <DrawerTitle>Edit {name}</DrawerTitle>
      </DrawerHeader>
      <DrawerBody>
        <span data-testid='panel-field'>{name}</span>
      </DrawerBody>
      <DrawerFooter>
        <Button data-testid='panel-save' onClick={handleSave}>
          Save
        </Button>
      </DrawerFooter>
    </>
  );
};

/** Called each time a skeleton mounts. */
const skeletonMounts = rs.fn();
const EditSkeleton = ({ name }: EditProps) => {
  useEffect(() => {
    skeletonMounts();
  }, []);
  return <DrawerSkeleton title={`Edit ${name}`} />;
};

const DrawerFrame = ({ controller, children }: OverlayFrameProps<EditProps>) => (
  <Drawer {...controller.rootProps} data-testid='edit'>
    <DrawerContent>{children}</DrawerContent>
  </Drawer>
);

const DialogFrame = ({ controller, children }: OverlayFrameProps<EditProps>) => (
  <Dialog {...controller.rootProps} data-testid='edit'>
    <DialogContent>{children}</DialogContent>
  </Dialog>
);

/** Names its root after the payload, as a frame with a payload-specific test id would. */
const PayloadFrame = ({ name, controller, children }: OverlayFrameProps<EditProps>) => (
  <Drawer {...controller.rootProps} data-testid={`edit-${name}`}>
    <DrawerContent>{children}</DrawerContent>
  </Drawer>
);

/** Titles itself with the payload, and closes through the controller it receives. */
const PayloadSkeleton = ({ name, controller }: EditProps) => {
  const handleCancel = () => controller.close(`cancelled ${name}`);
  return (
    <DrawerSkeleton
      title={`Edit ${name}`}
      footer={
        <Button data-testid='skeleton-cancel' onClick={handleCancel}>
          Cancel
        </Button>
      }
    />
  );
};

const skeletonError = new Error('skeleton render');
/** Set by the skeleton on screen: makes it throw from its next render on. */
let breakSkeleton: () => void = () => undefined;
const BreakableSkeleton = ({ name }: EditProps) => {
  const [broken, setBroken] = useState(false);
  useEffect(() => {
    breakSkeleton = () => setBroken(true);
  }, []);
  if (broken) throw skeletonError;
  return <DrawerSkeleton title={`Edit ${name}`} />;
};

const InnerDialog = ({ controller }: OverlayProps) => (
  <Dialog {...controller.rootProps} data-testid='inner'>
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Inner</DialogTitle>
      </DialogHeader>
    </DialogContent>
  </Dialog>
);

/** A framed definition with its own panel cache, as a fresh module would have. */
const createFramed = (
  frame: ComponentType<OverlayFrameProps<EditProps>> = DrawerFrame,
  skeleton: ComponentType<EditProps> = EditSkeleton,
) => {
  const panel = createDeferredLoad<ComponentType<EditProps>>();
  const Overlay = defineOverlay(panel.load, { frame, skeleton });
  return { ...panel, Overlay };
};

interface OpenerProps {
  definition: OverlayDefinition<{ name: string }, string>;
  onResult: (result?: string) => void;
}
const Opener = ({ definition, onResult }: OpenerProps) => {
  const overlay = useOverlay(definition);
  const handleClick = async () => onResult(await overlay.open({ name: 'Jane' }));
  return (
    <Button data-testid='open' onClick={handleClick}>
      Open
    </Button>
  );
};

/** Lets the promise callbacks queued so far run. */
const nextTask = () => new Promise(resolve => setTimeout(resolve, 0));

describe('defineOverlay(load, { frame, skeleton })', () => {
  beforeEach(() => {
    skeletonMounts.mockClear();
  });

  afterEach(() => {
    rs.restoreAllMocks();
  });

  it.each([
    ['Drawer', DrawerFrame],
    ['Dialog', DialogFrame],
  ])(
    '%s: opens the frame with the skeleton at once, then swaps the panel into the same content',
    async (_, frame) => {
      const user = userEvent.setup();
      const framed = createFramed(frame);
      render(
        <OverlayProvider>
          <Opener definition={framed.Overlay} onResult={rs.fn()} />
        </OverlayProvider>,
      );

      await user.click(screen.getByTestId('open'));
      const content = await screen.findByTestId('edit--content');
      // The first commit: the frame's real root with the skeleton and the loading status inside.
      expect(screen.getByTestId('edit--skeleton')).toBeInTheDocument();
      expect(screen.getByTestId('edit--loading')).toBeInTheDocument();
      expect(screen.queryByTestId('panel-field')).toBeNull();
      await flushLayers();
      const titleId = screen.getByTestId('edit--skeleton--title').id;
      expect(content).toHaveAttribute('aria-labelledby', titleId);
      expect(document.getElementById(titleId)).toHaveTextContent('Edit Jane');

      await act(async () => framed.resolve(EditPanel));

      expect(await screen.findByTestId('panel-field')).toHaveTextContent('Jane');
      // Swapped inside the same content: the panel's title takes the skeleton's id and name.
      expect(screen.getByTestId('edit--content')).toBe(content);
      expect(screen.getByTestId('edit--title')).toHaveAttribute('id', titleId);
      expect(content).toHaveAttribute('aria-labelledby', titleId);
      expect(document.getElementById(titleId)).toHaveTextContent('Edit Jane');
      expect(content).toHaveAttribute('data-state', 'open');
      expect(screen.queryByTestId('edit--skeleton')).toBeNull();
      expect(screen.queryByTestId('edit--loading')).toBeNull();
      expect(framed.load).toHaveBeenCalledTimes(1);
    },
  );

  it('renders the panel in the first commit and no skeleton when the code is loaded', async () => {
    const user = userEvent.setup();
    const onResult = rs.fn();
    const framed = createFramed();
    render(
      <OverlayProvider>
        <Opener definition={framed.Overlay} onResult={onResult} />
      </OverlayProvider>,
    );
    await user.click(screen.getByTestId('open'));
    await act(async () => framed.resolve(EditPanel));
    await user.click(await screen.findByTestId('panel-save'));
    await waitFor(() => expect(onResult).toHaveBeenCalledExactlyOnceWith('saved Jane'));
    await waitFor(() => expect(screen.queryByTestId('edit--content')).toBeNull());
    skeletonMounts.mockClear();

    await user.click(screen.getByTestId('open'));

    await screen.findByTestId('edit--content');
    expect(screen.getByTestId('panel-field')).toBeInTheDocument();
    expect(screen.queryByTestId('edit--loading')).toBeNull();
    expect(skeletonMounts).not.toHaveBeenCalled();
    expect(framed.load).toHaveBeenCalledTimes(1);
  });

  it('passes the payload and the controller to the frame and the skeleton', async () => {
    const user = userEvent.setup();
    const onResult = rs.fn();
    const framed = createFramed(PayloadFrame, PayloadSkeleton);
    render(
      <OverlayProvider>
        <Opener definition={framed.Overlay} onResult={onResult} />
      </OverlayProvider>,
    );

    await user.click(screen.getByTestId('open'));

    expect(await screen.findByTestId('edit-Jane--content')).toHaveAttribute('data-state', 'open');
    expect(screen.getByTestId('edit-Jane--skeleton--title')).toHaveTextContent('Edit Jane');
    await user.click(screen.getByTestId('skeleton-cancel'));
    await waitFor(() => expect(onResult).toHaveBeenCalledExactlyOnceWith('cancelled Jane'));
  });

  it("names the frame after its panel once the panel's code is in", async () => {
    const framed = createFramed();
    // What the provider renders: the store opens through the definition's internal load.
    const definition = framed.Overlay as InternalOverlayDefinition<{ name: string }, string>;

    const Framed = await definition.load();
    expect(Framed.displayName).toBe('OverlayFrame');
    framed.resolve(EditPanel);
    await definition.preload();

    expect(Framed.displayName).toBe('OverlayFrame(EditPanel)');
  });

  it("waits in preload() for the panel's code, and loads again after a failure", async () => {
    const framed = createFramed();
    const settled = rs.fn();

    const failed = framed.Overlay.preload().then(settled);
    await nextTask();
    expect(settled).not.toHaveBeenCalled();
    framed.reject(new Error('offline'));
    await failed;
    expect(settled).toHaveBeenCalledExactlyOnceWith(undefined);

    const retried = framed.Overlay.preload().then(settled);
    expect(framed.load).toHaveBeenCalledTimes(2);
    await nextTask();
    expect(settled).toHaveBeenCalledTimes(1);
    framed.resolve(EditPanel);
    await retried;
    expect(settled).toHaveBeenCalledTimes(2);
  });

  it('closes with the exit over the skeleton when the panel fails to load, reports once, and the next open loads again', async () => {
    rs.spyOn(console, 'error').mockImplementation(() => undefined);
    animateExit('[data-testid="edit--content"]');
    const user = userEvent.setup();
    const onError = rs.fn();
    const onResult = rs.fn();
    const framed = createFramed();
    render(
      <OverlayProvider onError={onError}>
        <Opener definition={framed.Overlay} onResult={onResult} />
      </OverlayProvider>,
    );
    await user.click(screen.getByTestId('open'));
    const content = await screen.findByTestId('edit--content');
    await flushLayers();

    const loadError = new Error('panel chunk');
    await act(async () => framed.reject(loadError));

    await waitFor(() => expect(onResult).toHaveBeenCalledExactlyOnceWith(undefined));
    expect(onError).toHaveBeenCalledExactlyOnceWith(loadError);
    await flushLayers();
    expect(content).toHaveAttribute('data-state', 'closed');
    expect(screen.getByTestId('edit--skeleton')).toBeInTheDocument();
    fireEvent.animationEnd(content);
    await waitFor(() => expect(screen.queryByTestId('edit--content')).toBeNull());
    expect(onError).toHaveBeenCalledTimes(1);

    await user.click(screen.getByTestId('open'));
    await screen.findByTestId('edit--skeleton');
    expect(framed.load).toHaveBeenCalledTimes(2);
    await act(async () => framed.resolve(EditPanel));
    expect(await screen.findByTestId('panel-field')).toBeInTheDocument();
  });

  it('reports once and removes the overlay without its exit when the skeleton throws', async () => {
    rs.spyOn(console, 'error').mockImplementation(() => undefined);
    animateExit('[data-testid="edit--content"]');
    const user = userEvent.setup();
    const onError = rs.fn();
    const onResult = rs.fn();
    const framed = createFramed(DrawerFrame, BreakableSkeleton);
    render(
      <OverlayProvider onError={onError}>
        <Opener definition={framed.Overlay} onResult={onResult} />
      </OverlayProvider>,
    );
    await user.click(screen.getByTestId('open'));
    expect(await screen.findByTestId('edit--content')).toHaveAttribute('data-state', 'open');
    await flushLayers();

    act(() => breakSkeleton());

    await waitFor(() => expect(onResult).toHaveBeenCalledExactlyOnceWith(undefined));
    // Gone at once: a closing content would wait here for its animationend.
    expect(screen.queryByTestId('edit--content')).toBeNull();
    await flushLayers();
    expect(onError).toHaveBeenCalledExactlyOnceWith(skeletonError);
  });

  it('keeps the skeleton when the panel arrives after a dismissal', async () => {
    animateExit('[data-testid="edit--content"]');
    const user = userEvent.setup();
    const onError = rs.fn();
    const onResult = rs.fn();
    const framed = createFramed();
    render(
      <OverlayProvider onError={onError}>
        <Opener definition={framed.Overlay} onResult={onResult} />
      </OverlayProvider>,
    );
    await user.click(screen.getByTestId('open'));
    const content = await screen.findByTestId('edit--content');
    await flushLayers();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(onResult).toHaveBeenCalledExactlyOnceWith(undefined));

    await act(async () => framed.resolve(EditPanel));
    await flushLayers();

    // The exit plays over the skeleton: a closing overlay never shows a panel it did not show.
    expect(screen.queryByTestId('panel-field')).toBeNull();
    expect(screen.getByTestId('edit--skeleton')).toBeInTheDocument();
    expect(content).toHaveAttribute('data-state', 'closed');
    fireEvent.animationEnd(content);
    await waitFor(() => expect(screen.queryByTestId('edit--content')).toBeNull());
    expect(onError).not.toHaveBeenCalled();
  });

  it('loads once and keeps one content node under StrictMode', async () => {
    const user = userEvent.setup();
    const framed = createFramed();
    render(
      <StrictMode>
        <OverlayProvider>
          <Opener definition={framed.Overlay} onResult={rs.fn()} />
        </OverlayProvider>
      </StrictMode>,
    );
    await user.click(screen.getByTestId('open'));
    const content = await screen.findByTestId('edit--content');
    await flushLayers();

    await act(async () => framed.resolve(EditPanel));

    await screen.findByTestId('panel-field');
    expect(screen.getAllByTestId('edit--content')).toEqual([content]);
    expect(framed.load).toHaveBeenCalledTimes(1);
  });

  it('resolves undefined and never shows the panel when closeOnChange changes during the skeleton', async () => {
    animateExit('[data-testid="edit--content"]');
    const user = userEvent.setup();
    const onError = rs.fn();
    const onResult = rs.fn();
    const framed = createFramed();
    const renderPage = (page: string) => (
      <OverlayProvider closeOnChange={page} onError={onError}>
        <Opener definition={framed.Overlay} onResult={onResult} />
      </OverlayProvider>
    );
    const { rerender } = render(renderPage('a'));
    await user.click(screen.getByTestId('open'));
    const content = await screen.findByTestId('edit--content');

    rerender(renderPage('b'));
    await waitFor(() => expect(onResult).toHaveBeenCalledExactlyOnceWith(undefined));
    await act(async () => framed.resolve(EditPanel));
    await flushLayers();

    expect(content).toHaveAttribute('data-state', 'closed');
    expect(screen.queryByTestId('panel-field')).toBeNull();
    expect(screen.getByTestId('edit--skeleton')).toBeInTheDocument();
    fireEvent.animationEnd(content);
    await waitFor(() => expect(screen.queryByTestId('edit--content')).toBeNull());
    expect(onResult).toHaveBeenCalledTimes(1);
    expect(onError).not.toHaveBeenCalled();
  });

  it('resolves undefined and reports nothing when the provider unmounts during the skeleton', async () => {
    const user = userEvent.setup();
    const onError = rs.fn();
    const onResult = rs.fn();
    const framed = createFramed();
    const { unmount } = render(
      <OverlayProvider onError={onError}>
        <Opener definition={framed.Overlay} onResult={onResult} />
      </OverlayProvider>,
    );
    await user.click(screen.getByTestId('open'));
    await screen.findByTestId('edit--skeleton');

    unmount();
    await act(async () => framed.resolve(EditPanel));

    await waitFor(() => expect(onResult).toHaveBeenCalledExactlyOnceWith(undefined));
    expect(onError).not.toHaveBeenCalled();
  });

  it('preloads a useOverlay inside the panel and stacks its overlay above the frame', async () => {
    const user = userEvent.setup();
    const onResult = rs.fn();
    const loadInner = rs.fn(async () => InnerDialog);
    const InnerOverlay = defineOverlay(loadInner);
    const NestingPanel = (_: EditProps) => {
      const inner = useOverlay(InnerOverlay);
      const handleOpenInner = () => inner.open();
      return (
        <DrawerBody>
          <Button data-testid='open-inner' onClick={handleOpenInner}>
            Open inner
          </Button>
        </DrawerBody>
      );
    };
    const framed = createFramed();
    render(
      <OverlayProvider>
        <Opener definition={framed.Overlay} onResult={onResult} />
      </OverlayProvider>,
    );
    await user.click(screen.getByTestId('open'));
    await screen.findByTestId('edit--skeleton');
    expect(loadInner).not.toHaveBeenCalled();

    await act(async () => framed.resolve(NestingPanel));

    // Preloaded when the panel mounts, as inside any managed overlay.
    await screen.findByTestId('open-inner');
    expect(loadInner).toHaveBeenCalledTimes(1);
    await flushLayers();
    await user.click(screen.getByTestId('open-inner'));
    await screen.findByTestId('inner--content');
    await flushLayers();
    // The inner overlay is the top layer: Escape closes it and leaves the frame open.
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByTestId('inner--content')).toBeNull());
    expect(screen.getByTestId('edit--content')).toHaveAttribute('data-state', 'open');
    expect(onResult).not.toHaveBeenCalled();
    expect(loadInner).toHaveBeenCalledTimes(1);
  });

  it('shares one load between two open instances', async () => {
    const user = userEvent.setup();
    const framed = createFramed();
    render(
      <OverlayProvider>
        <Opener definition={framed.Overlay} onResult={rs.fn()} />
      </OverlayProvider>,
    );
    await user.click(screen.getByTestId('open'));
    await screen.findByTestId('edit--skeleton');
    await flushLayers();

    // A click only: user.click would also press outside the open drawer and dismiss it.
    await act(async () => {
      fireEvent.click(screen.getByTestId('open'));
    });

    await waitFor(() => expect(screen.getAllByTestId('edit--skeleton')).toHaveLength(2));
    expect(framed.load).toHaveBeenCalledTimes(1);
    await act(async () => framed.resolve(EditPanel));
    await waitFor(() => expect(screen.getAllByTestId('panel-field')).toHaveLength(2));
    expect(screen.queryByTestId('edit--skeleton')).toBeNull();
    expect(framed.load).toHaveBeenCalledTimes(1);
  });

  it('shows no skeleton when a hover preload finished before the click', async () => {
    const user = userEvent.setup();
    const framed = createFramed();
    render(
      <OverlayProvider>
        <Opener definition={framed.Overlay} onResult={rs.fn()} />
      </OverlayProvider>,
    );
    const preloaded = framed.Overlay.preload();
    framed.resolve(EditPanel);
    await preloaded;

    await user.click(screen.getByTestId('open'));

    await screen.findByTestId('edit--content');
    expect(screen.getByTestId('panel-field')).toBeInTheDocument();
    expect(screen.queryByTestId('edit--loading')).toBeNull();
    expect(skeletonMounts).not.toHaveBeenCalled();
    expect(framed.load).toHaveBeenCalledTimes(1);
  });

  it('loads once when a hover preload is still in flight at the click', async () => {
    const user = userEvent.setup();
    const framed = createFramed();
    render(
      <OverlayProvider>
        <Opener definition={framed.Overlay} onResult={rs.fn()} />
      </OverlayProvider>,
    );
    framed.Overlay.preload();

    await user.click(screen.getByTestId('open'));
    await screen.findByTestId('edit--skeleton');
    await act(async () => framed.resolve(EditPanel));

    expect(await screen.findByTestId('panel-field')).toBeInTheDocument();
    expect(framed.load).toHaveBeenCalledTimes(1);
  });
});
