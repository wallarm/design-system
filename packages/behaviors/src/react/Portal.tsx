import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

/** @experimental */
export interface PortalProps {
  children: ReactNode;
  /** Where to render; `document.body` when not given or `null`. */
  container?: HTMLElement | null;
}

/**
 * Renders its children into `container` or `document.body`, and nothing where no `document` exists (SSR).
 * @stable
 */
export function Portal({ children, container }: PortalProps) {
  if (typeof document === 'undefined') {
    return null;
  }
  return createPortal(children, container ?? document.body);
}

Portal.displayName = 'Portal';
