import { useEffect, useState, useSyncExternalStore } from 'react';

import { Portal, ToastRegion } from '@wallarm-org/behaviors/react';

import { cn } from '../../../utils/cn';
import type { TestableProps } from '../../../utils/testId';
import { usePortalContainer } from '../Popover/usePortalContainer';
import { Toast } from './Toast';
import { toastStore } from './toasterApi';

export interface ToasterProps extends TestableProps {}

// The mounted Toasters, oldest first, shared by every copy of the package like the store: only the
// oldest renders a region (O9: DS renders every toast once per Toaster).
interface Regions {
  mounted: readonly object[];
  listeners: Set<() => void>;
}
const isRegions = (value: unknown): value is Regions =>
  typeof value === 'object' &&
  value !== null &&
  'mounted' in value &&
  Array.isArray(value.mounted) &&
  value.mounted.every(token => typeof token === 'object' && token !== null) &&
  'listeners' in value &&
  value.listeners instanceof Set &&
  [...value.listeners].every(listener => typeof listener === 'function');
const REGIONS_KEY = Symbol.for('wds.toaster.regions@1');
// Made by the first copy only: one that replaced a record it can't read would fork the registry.
if (Reflect.get(globalThis, REGIONS_KEY) === undefined) {
  Reflect.set(globalThis, REGIONS_KEY, { mounted: [], listeners: new Set() });
}
const shared: unknown = Reflect.get(globalThis, REGIONS_KEY);
if (!isRegions(shared)) {
  throw new Error('wds.toaster.regions@1 holds a record this copy cannot read');
}
const regions: Regions = shared;
const notify = () => {
  for (const listener of regions.listeners) listener();
};
const subscribe = (listener: () => void) => {
  regions.listeners.add(listener);
  return () => {
    regions.listeners.delete(listener);
  };
};

function useOwnsRegion() {
  const [token] = useState(() => ({}));
  useEffect(() => {
    regions.mounted = [...regions.mounted, token];
    notify();
    return () => {
      regions.mounted = regions.mounted.filter(other => other !== token);
      notify();
    };
  }, [token]);
  const owns = () => regions.mounted[0] === token;
  return useSyncExternalStore(subscribe, owns, owns);
}

// DS Toaster's class string; only the toast selector changed, `[data-scope=toast][data-part=root]`
// → `[data-slot=toast]` (R158).
export const REGION_CLASSES = cn(
  'fixed right-0 bottom-0 !z-(--toast-z-index) mx-auto flex max-w-[560px] flex-col gap-12 p-24',
  '[&_[data-slot=toast]]:z-[var(--z-index)] [&_[data-slot=toast]]:h-[var(--height)] [&_[data-slot=toast]]:[translate:var(--x)_var(--y)] [&_[data-slot=toast]]:scale-[var(--scale)] [&_[data-slot=toast]]:opacity-[var(--opacity)]',
  '[&_[data-slot=toast]]:[transition-property:translate,scale,opacity,height,box-shadow,visibility] [&_[data-slot=toast]]:[transition-duration:var(--transition-duration-toast)] [&_[data-slot=toast]]:[transition-timing-function:var(--ease-panel)]',
  '[&_[data-slot=toast][data-state=closed]]:[transition-property:translate,scale,opacity,height] [&_[data-slot=toast][data-state=closed]]:[transition-duration:var(--transition-duration-toast-exit)] [&_[data-slot=toast][data-state=closed]]:[transition-timing-function:var(--ease-out)]',
  'motion-reduce:[&_[data-slot=toast]]:[transition-property:opacity] motion-reduce:[&_[data-slot=toast][data-state=closed]]:[transition-property:opacity]',
  'motion-reduce:[&_[data-slot=toast]]:[translate:var(--x)_calc(var(--lift-amount)*var(--index))] motion-reduce:[&_[data-slot=toast]]:scale-none motion-reduce:[&_[data-slot=toast][data-stack]]:[translate:var(--x)_calc(var(--lift)*var(--offset))]',
  '[&_[data-slot=toast]]:after:pointer-events-none [&_[data-slot=toast]]:after:absolute [&_[data-slot=toast]]:after:inset-0 [&_[data-slot=toast]]:after:z-[1] [&_[data-slot=toast]]:after:rounded-[inherit] [&_[data-slot=toast]]:after:opacity-0 [&_[data-slot=toast]]:after:content-[""] [&_[data-slot=toast]]:after:[transition:opacity_var(--transition-duration-toast)_var(--ease-panel)]',
  '[&_[data-slot=toast][data-state=closed]]:after:[transition:opacity_var(--transition-duration-toast-exit)_var(--ease-out)]',
  '[&_[data-slot=toast]:not([data-first]):not([data-stack])]:after:opacity-100 [&_[data-slot=toast]:not([data-first]):not([data-stack])]:after:[background:--alpha(var(--color-white)/50%)]',
  '[&_[data-slot=toast]:nth-child(2):not([data-stack])]:after:opacity-100 [&_[data-slot=toast]:nth-child(2):not([data-stack])]:after:[background:--alpha(var(--color-white)/20%)]',
);

/**
 * The toast region (DS `Toaster`) on the kernel `toastRegion`: mount one at the app root. A second
 * one on the page renders nothing until the first unmounts (O9).
 */
export const Toaster = ({ 'data-testid': testId }: ToasterProps) => {
  const owns = useOwnsRegion();
  const container = usePortalContainer();
  const toasts = useSyncExternalStore(toastStore.subscribe, toastStore.toasts, toastStore.toasts);
  if (!owns || container === undefined) return null;

  return (
    <Portal container={container}>
      <ToastRegion store={toastStore} data-testid={testId} className={REGION_CLASSES}>
        {toasts.map(toast => (
          <Toast key={toast.id} toast={toast} />
        ))}
      </ToastRegion>
    </Portal>
  );
};

Toaster.displayName = 'Toaster';
