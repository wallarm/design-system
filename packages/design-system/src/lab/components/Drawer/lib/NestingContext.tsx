import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';

import { type PanelKind, usePanel } from './PanelContext';

/**
 * components/Drawer/DrawerNestingContext.tsx without the hand memo: counts the open same-kind
 * panels nested under this one, transitively through the React tree. A Drawer pushes back only for
 * a nested Drawer, a Dialog only for a nested Dialog.
 */
interface Registry {
  /** Counts an open descendant of `kind` here and in every ancestor; returns the unregister. */
  registerNested: (kind: PanelKind) => () => void;
}

const RegistryContext = createContext<Registry | null>(null);
const CountContext = createContext(0);

/** Under the panel root; `open` is the root's open state (`parts.useRoot`, read by the root's skin). */
export function NestingProvider({ open, children }: { open: boolean; children: ReactNode }) {
  const { kind } = usePanel();
  const parent = useContext(RegistryContext);
  const [count, setCount] = useState(0);
  // One registry for the provider's life: a child's effect keys on it. `kind` never changes, and
  // `parent` is the enclosing provider's, equally fixed for its life.
  const [registry] = useState<Registry>(() => ({
    registerNested: childKind => {
      const unregister = parent?.registerNested(childKind);
      const same = childKind === kind;
      if (same) setCount(n => n + 1);
      return () => {
        if (same) setCount(n => n - 1);
        unregister?.();
      };
    },
  }));

  // Announced to the ancestors while open.
  useEffect(() => {
    if (!open || !parent) return;
    return parent.registerNested(kind);
  }, [open, parent, kind]);

  return (
    <RegistryContext value={registry}>
      <CountContext value={count}>{children}</CountContext>
    </RegistryContext>
  );
}

NestingProvider.displayName = 'NestingProvider';

/** The count of open same-kind panels nested under this one. */
export const useNestedSameKindCount = () => useContext(CountContext);
