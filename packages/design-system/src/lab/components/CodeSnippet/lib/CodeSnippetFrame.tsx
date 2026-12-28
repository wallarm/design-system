// components/CodeSnippet/internal/CodeSnippetFrame.tsx on the behaviors kernel: the fullscreen host is
// a `pushLayer` layer and a `trapFocus` trap where DS has Zag's dismissable layer and focus trap.
import type { FC, HTMLAttributes, ReactNode, Ref } from 'react';
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';

import { type Layer, pushLayer, trapFocus } from '@wallarm-org/behaviors';
import { LayerParentContext, useLayerParent } from '@wallarm-org/behaviors/react';
import { createPortal } from 'react-dom';

import { cn } from '../../../../utils/cn';
import { useTestId } from '../../../../utils/testId';

export interface CodeSnippetFrameProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  ref?: Ref<HTMLDivElement>;
  isFullscreen: boolean;
  setIsFullscreen: (fullscreen: boolean) => void;
  children: ReactNode;
}

/**
 * Fullscreen fills the viewport inset: the sizing/margin resets make `cn` drop conflicting
 * consumer utilities (e.g. `h-[240px]`, `max-w-[600px]`, `mx-auto`) while fullscreen is on.
 *
 * z-index follows the drawer/dialog formula (overlay 40, content 50, +20 per layer): the host
 * is a kernel layer while fullscreen, so `--layer-index` stacks the frame above the drawer or
 * dialog it was opened from (standalone: layer 0, i.e. 40/50).
 */
const FULLSCREEN_CLASSES = cn(
  // Enter only: moving the persistent host back inline must not wait for an exit.
  'scale-100 opacity-100 transition-[opacity,scale] duration-overlay ease-panel',
  'starting:scale-96 starting:opacity-0 motion-reduce:starting:scale-100',
  'fixed inset-16 m-0 h-auto max-h-[none] min-h-0 w-auto max-w-[none] min-w-0',
  'z-[calc(var(--drawer-positioner-z-index)+(var(--layer-index,0)*var(--drawer-level-ratio)))]',
);
const BACKDROP_CLASSES = cn(
  'fixed inset-0 bg-component-dialog-overlay backdrop-blur-xs',
  'opacity-100 transition-opacity duration-overlay ease-panel starting:opacity-0',
  'z-[calc(var(--drawer-overlay-z-index)+(var(--layer-index,0)*var(--drawer-level-ratio)))]',
);
const HOST_CLASSES = 'contents';

const noop = () => {
  // static store: nothing to unsubscribe
};
const subscribeNoop = () => noop;
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

const createHost = (): HTMLDivElement | null => {
  if (typeof document === 'undefined') return null;
  const host = document.createElement('div');
  host.className = HOST_CLASSES;
  return host;
};

/**
 * Frame shell shared by CodeSnippetRoot and CodeEditorRoot.
 *
 * The root `<div>` (with every consumer prop, `className` and `ref`) is always
 * rendered through `createPortal` into one persistent host element. Entering or
 * leaving fullscreen only moves that host between an inline placeholder and
 * `document.body`, so the subtree is never remounted (child state, focus
 * targets, editor instances survive). Fullscreen classes are merged into the
 * consumer `className`, not substituted.
 *
 * SSR: on the server (and during the hydration pass) the root renders inline
 * inside the placeholder; the client switches to the portal right after
 * hydration (a one-time remount at mount, never on fullscreen toggle).
 */
export const CodeSnippetFrame: FC<CodeSnippetFrameProps> = ({
  ref,
  isFullscreen,
  setIsFullscreen,
  className,
  children,
  ...props
}) => {
  const backdropTestId = useTestId('backdrop');
  const placeholderRef = useRef<HTMLDivElement>(null);
  const outerParent = useLayerParent();
  const layerRef = useRef<Layer | null>(null);
  // Overlays opened inside (a tooltip) nest under the fullscreen layer while there is one.
  const layerParent = () => layerRef.current ?? outerParent();
  const [host] = useState(createHost);
  const canPortal = useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);
  const portalReady = canPortal && host !== null;

  // Detach the host when the frame unmounts (separate effect so fullscreen
  // toggles never remove the host before moving it).
  useLayoutEffect(() => {
    if (!host) return;
    return () => host.remove();
  }, [host]);

  // Move the host between the inline placeholder and document.body.
  useLayoutEffect(() => {
    if (!portalReady || !host) return;
    const target = isFullscreen ? document.body : placeholderRef.current;
    if (!target || host.parentNode === target) return;
    const active = document.activeElement;
    const refocus = active instanceof HTMLElement && host.contains(active) ? active : null;
    target.appendChild(host);
    if (refocus && !refocus.isSameNode(document.activeElement)) {
      refocus.focus({ preventScroll: true });
    }
  }, [portalReady, host, isFullscreen]);

  // While fullscreen the host (backdrop + frame) sits on document.body, outside any open modal
  // drawer/dialog. A layer whose logical parent is that drawer/dialog keeps the host out of its
  // inert outside, a press here is not "outside" it, and `--layer-index` lifts the z-index above
  // it. Outside presses and focus never exit (the backdrop's onClick does). Escape reaches the
  // layer after the content's own handlers, so one that prevents it keeps fullscreen; the parent
  // closing exits too. Focus is trapped in the frame (the backdrop covers everything else).
  useEffect(() => {
    if (!isFullscreen || !host) return;
    const layer = pushLayer({
      preset: 'dialog',
      owner: 'code-snippet-fullscreen',
      element: host,
      parent: outerParent,
      dismissOnOutsidePress: () => false,
      dismissOnFocusOutside: () => false,
      onDismiss: () => setIsFullscreen(false),
    });
    layerRef.current = layer;
    // As Zag's trap: on exit focus goes back to what had it on entry (the fullscreen button), also
    // after a backdrop click, which drops focus to <body>.
    let returnTo: Element | null = null;
    const untrap = trapFocus(() => [host], {
      onActivate: before => {
        returnTo = before;
      },
    });
    return () => {
      untrap();
      layerRef.current = null;
      layer.remove();
      if (returnTo instanceof HTMLElement && returnTo.isConnected && returnTo !== document.body) {
        returnTo.focus({ preventScroll: true });
      }
    };
  }, [isFullscreen, host, setIsFullscreen, outerParent]);

  const frame = (
    <>
      {isFullscreen ? (
        <div
          aria-hidden='true'
          data-testid={backdropTestId}
          className={BACKDROP_CLASSES}
          onClick={() => setIsFullscreen(false)}
        />
      ) : null}
      <div {...props} ref={ref} className={cn(className, isFullscreen && FULLSCREEN_CLASSES)}>
        <LayerParentContext value={layerParent}>{children}</LayerParentContext>
      </div>
    </>
  );

  return (
    <div ref={placeholderRef} data-slot='code-snippet-frame' className={HOST_CLASSES}>
      {portalReady && host ? createPortal(frame, host) : frame}
    </div>
  );
};

CodeSnippetFrame.displayName = 'CodeSnippetFrame';
