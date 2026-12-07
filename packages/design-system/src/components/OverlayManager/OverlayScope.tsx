import type { FC, ReactNode } from 'react';
import { OverlayInstanceContext, OverlayStoreContext } from './OverlayStoreContext';

export interface OverlayScopeProps {
  children: ReactNode;
}

/**
 * Hides the overlay providers above it from its children. Wrap each embedded remote in one: a
 * remote that shares this design-system module would otherwise open its overlays through the
 * host's provider, with the host's contexts. Below it, useOverlay throws until the remote mounts
 * its own OverlayProvider.
 */
export const OverlayScope: FC<OverlayScopeProps> = ({ children }) => (
  <OverlayStoreContext.Provider value={null}>
    <OverlayInstanceContext.Provider value={null}>{children}</OverlayInstanceContext.Provider>
  </OverlayStoreContext.Provider>
);

OverlayScope.displayName = 'OverlayScope';
