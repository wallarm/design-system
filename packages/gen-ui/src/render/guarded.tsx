import type { FC, ReactNode } from 'react';

import type { GenUiComponent } from '../core/define';
import { GuardedView } from './GuardedView';
import { SurfaceBoundary } from './SurfaceBoundary';

/** @experimental */
export interface GuardedProps {
  /** Untrusted: checked against the entry's schema on every render. */
  props: unknown;
  emit?: (event: string) => void;
  children?: ReactNode;
}

const ignore = () => undefined;

/**
 * An entry as a component of its own, guarded as every format guards it: props its schema rejects
 * hold the placeholder, and a View that throws renders nothing. Call it at module scope.
 * @experimental
 */
export const guarded = (entry: GenUiComponent): FC<GuardedProps> => {
  const Guarded: FC<GuardedProps> = ({ props, emit = ignore, children }) => (
    <SurfaceBoundary>
      <GuardedView component={entry} props={props} emit={emit}>
        {children}
      </GuardedView>
    </SurfaceBoundary>
  );
  Guarded.displayName = `Guarded${entry.name}`;
  return Guarded;
};
