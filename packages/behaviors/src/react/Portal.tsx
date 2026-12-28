import { createContext, type ReactNode, useContext } from 'react';

import { createPortal } from 'react-dom';

/**
 * Where a `Portal` without a `container` renders: a canvas, a shadow root or an element inside an
 * iframe. Every `Portal` provides its own container to what it renders, so an overlay opened inside
 * a portaled one (a submenu, a tooltip) follows it there (UI SDK `InheritedContainer`).
 * @experimental
 */
export const PortalContainerContext = createContext<Element | DocumentFragment | null>(null);

/** @experimental */
export interface PortalProps {
  children: ReactNode;
  /**
   * Where to render: an element, a shadow root or a fragment. When not given or `null`, the
   * nearest `PortalContainerContext` or `Portal` container, else `document.body`.
   */
  container?: Element | DocumentFragment | null;
}

/**
 * Renders its children into `container`, the inherited container or `document.body`, and nothing
 * where no `document` exists (SSR).
 * @stable
 */
export function Portal({ children, container }: PortalProps) {
  const inherited = useContext(PortalContainerContext);
  if (typeof document === 'undefined') {
    return null;
  }
  const target = container ?? inherited;
  return createPortal(
    <PortalContainerContext value={target}>{children}</PortalContainerContext>,
    target ?? document.body,
  );
}

Portal.displayName = 'Portal';
