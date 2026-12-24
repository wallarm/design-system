import type { ReactElement, ReactNode } from 'react';
import { cloneElement, isValidElement, useEffect, useState } from 'react';

import { Toast as ArkToast } from '@ark-ui/react/toast';

import { CircleCheck, Info, OctagonAlert, type SvgIconProps, TriangleAlert } from '../../icons';
import { MOTION_DURATION_MS } from '../../theme/motion';
import { cn } from '../../utils/cn';
import { TestIdProvider } from '../../utils/testId';
import { Loader } from '../Loader';
import { toastVariants } from './classes';
import { ToastClose } from './ToastClose';
import { ToastDescription } from './ToastDescription';
import { ToastIcon } from './ToastIcon';
import { ToastProgress } from './ToastProgress';
import { ToastTitle } from './ToastTitle';

// Icon mapping based on toast type
const toastIconMap: Record<
  Exclude<NonNullable<ToastData['type']>, 'default' | 'loading'>,
  { component: React.ComponentType<SvgIconProps>; className: string }
> = {
  success: {
    component: CircleCheck,
    className: 'text-component-toast-ic-success',
  },
  error: {
    component: OctagonAlert,
    className: 'text-component-toast-ic-destructive',
  },
  warning: {
    component: TriangleAlert,
    className: 'text-component-toast-ic-warning',
  },
  info: {
    component: Info,
    className: 'text-component-toast-ic-info',
  },
};

export const SIMPLE_TOAST_DURATION_MS = 5000;
export const EXTENDED_TOAST_DURATION_MS = 10000;

// Everything a caller decides about a toast. The id is not here: the toaster
// assigns one, and a caller may supply it only to address a toast that is
// already showing (see `ToastCreateOptions`).
export interface ToastOptions {
  title?: string;
  description?: string;
  type?: 'success' | 'error' | 'warning' | 'info' | 'loading' | 'default';
  actions?: ReactNode;
  icon?: ReactNode;
  /** Layout. A `description` forces `extended` and its longer timer. */
  variant?: 'extended' | 'simple';
  closable?: boolean;
  duration?: number;
}

// What the renderer receives. No index signature: one declared beside these
// fields swallows all of them under `Omit` / `Pick` / `keyof`, which is how
// `ToastCreateOptions` came to check no option name at all and to hand every
// field back as `unknown` under the declaration compiler — invisibly to
// `tsc --noEmit`. Ark's own extra properties reach this type through the single
// acknowledged cast in `Toaster.tsx`, which is a boundary worth seeing.
export interface ToastData extends ToastOptions {
  id: string;
}

export interface ToastProps {
  toast: ToastData;
}

/**
 * Floating notification rendered by `Toaster`.
 *
 * Two layouts: `simple` is a one-line title, `extended` adds a description and
 * a longer timer. Passing a `description` selects `extended` on its own — see
 * `resolveToastVariant`.
 */
export const Toast = ({ toast }: ToastProps) => {
  const toastVariant = resolveToastVariant(toast.variant, toast.description);
  const isSimple = toastVariant === 'simple';
  const closable = toast.closable !== false;

  const getToastIcon = (): ReactNode | null => {
    const toastType = toast.type || 'default';

    // Handle custom icon with inheritance
    if (toast.icon) {
      if (isValidElement(toast.icon)) {
        const iconElement = toast.icon as ReactElement;
        const existingProps = (iconElement.props || {}) as Record<string, unknown>;

        // Determine color class based on toast type
        const colorClass =
          toastType !== 'default' && toastType !== 'loading'
            ? toastIconMap[toastType]?.className
            : null;

        // Check if className already has color (text-* pattern)
        const existingClassName = existingProps.className as string | undefined;
        const hasColorClass = existingClassName?.includes('text-') ?? false;

        // Build new props: preserve existing, add defaults only if not present
        const newProps: Record<string, unknown> = {
          ...existingProps,
          // Always set size to 'lg' if not provided
          size: existingProps.size || 'lg',
        };

        // Add color class only if:
        // 1. Toast type has a color (not default/loading)
        // 2. Icon doesn't already have a color class
        if (colorClass && !hasColorClass) {
          newProps.className = cn(existingClassName, colorClass);
        }

        return cloneElement(iconElement, newProps);
      }
      return toast.icon;
    }

    // Default icon based on type
    if (toastType === 'default') return null;
    if (toastType === 'loading') {
      return <Loader type='sonner' size='lg' color='primary-alt' />;
    }

    const iconConfig = toastIconMap[toastType];
    if (!iconConfig) return null;

    const IconComponent = iconConfig.component;
    return <IconComponent size='lg' className={iconConfig.className} />;
  };

  const toastIcon = getToastIcon();
  const iconKey = toast.icon
    ? 'custom'
    : toast.type && toast.type !== 'default'
      ? toast.type
      : null;
  const [iconState, setIconState] = useState<{
    key: string | null;
    node: ReactNode;
    previous: ReactNode;
  }>({ key: iconKey, node: toastIcon, previous: null });

  if (iconState.key !== iconKey) {
    setIconState({
      key: iconKey,
      node: toastIcon,
      previous: iconKey && iconState.key ? iconState.node : null,
    });
  }

  useEffect(() => {
    if (!iconState.previous) return;
    // Transition events are not guaranteed when a transition is cancelled.
    const timer = setTimeout(() => {
      setIconState(current => ({ ...current, previous: null }));
    }, MOTION_DURATION_MS.fadeExit);
    return () => clearTimeout(timer);
  }, [iconState]);

  return (
    <ArkToast.Root
      key={toast.id}
      data-testid={toast.id}
      className={cn(toastVariants({ variant: toastVariant }))}
    >
      <TestIdProvider value={toast.id}>
        <div
          className={cn(
            'relative z-10 flex w-full gap-8',
            isSimple ? 'items-center' : 'items-start',
          )}
        >
          {toastIcon && (
            <ToastIcon iconKey={iconKey} previous={iconState.previous}>
              {toastIcon}
            </ToastIcon>
          )}

          <div
            className={cn(
              'flex flex-1',
              isSimple ? 'flex-row items-center gap-16' : 'flex-col gap-8',
            )}
          >
            <div className='flex-1 py-2'>
              {toast.title && <ToastTitle variant={toastVariant}>{toast.title}</ToastTitle>}
              {!isSimple && toast.description && (
                <ToastDescription>{toast.description}</ToastDescription>
              )}
            </div>

            {toast.actions}
          </div>

          {closable && <ToastClose />}
        </div>

        {toast.type !== 'loading' && (
          <ToastProgress
            key={`${toast.type}:${toast.duration}`}
            duration={
              toast.duration ?? (isSimple ? SIMPLE_TOAST_DURATION_MS : EXTENDED_TOAST_DURATION_MS)
            }
          />
        )}
      </TestIdProvider>
    </ArkToast.Root>
  );
};

Toast.displayName = 'Toast';

// Which layout a toast ends up in.
//
// `simple` is a single row and renders the title ALONE, so a `description`
// handed to it would be dropped without a trace — and the description is
// usually the actionable half (an error's reason, what happens next). Losing
// the caller's text is never the better reading of the pair, so a description
// decides the layout whenever there is one; `variant` decides it otherwise.
//
// Shared with the toaster, which sizes the auto-dismiss timer off the same
// answer: text nobody has time to read is the other way to lose it.
//
// Kept as line comments deliberately: scripts/metadata publishes the JSDoc of
// the first JSDoc'd `const` in the file as the COMPONENT's description, and
// this resolver is declared right after it.
export const resolveToastVariant = (
  variant: ToastOptions['variant'],
  description: ToastOptions['description'],
): NonNullable<ToastOptions['variant']> =>
  description || variant === 'extended' ? 'extended' : 'simple';
