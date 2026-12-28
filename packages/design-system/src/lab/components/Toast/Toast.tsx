import {
  type ComponentType,
  cloneElement,
  isValidElement,
  type ReactNode,
  useEffect,
  useState,
} from 'react';

import type { ToastRecord } from '@wallarm-org/behaviors';
import { ToastRoot } from '@wallarm-org/behaviors/react';

import { Loader } from '../../../components/Loader';
import { toastVariants } from '../../../components/Toast/classes';
import { ToastIcon } from '../../../components/Toast/ToastIcon';
import { CircleCheck, Info, OctagonAlert, type SvgIconProps, TriangleAlert } from '../../../icons';
import { MOTION_DURATION_MS } from '../../../theme/motion';
import { cn } from '../../../utils/cn';
import { TestIdProvider } from '../../../utils/testId';
import { ToastClose } from './ToastClose';
import { toastContent } from './toastContent';
import { ToastDescription } from './ToastDescription';
import { resolveToastVariant } from './toasterApi';
import { ToastProgress } from './ToastProgress';
import { ToastTitle } from './ToastTitle';

const toastIconMap: Record<
  string,
  { component: ComponentType<SvgIconProps>; className: string } | undefined
> = {
  success: { component: CircleCheck, className: 'text-component-toast-ic-success' },
  error: { component: OctagonAlert, className: 'text-component-toast-ic-destructive' },
  warning: { component: TriangleAlert, className: 'text-component-toast-ic-warning' },
  info: { component: Info, className: 'text-component-toast-ic-info' },
};

// DS `getToastIcon`: a custom icon gets size `lg` and the type's colour unless its className
// already holds `'text-'` (a substring test, O10, copied).
const toastIcon = (icon: ReactNode, type: string): ReactNode => {
  if (icon) {
    if (!isValidElement<{ className?: string; size?: string }>(icon)) return icon;
    const { className, size } = icon.props;
    const colorClass = toastIconMap[type]?.className;
    return cloneElement(icon, {
      size: size || 'lg',
      ...(colorClass && !className?.includes('text-')
        ? { className: cn(className, colorClass) }
        : {}),
    });
  }
  if (type === 'loading') return <Loader type='sonner' size='lg' color='primary-alt' />;
  const config = toastIconMap[type];
  if (!config) return null;
  const IconComponent = config.component;
  return <IconComponent size='lg' className={config.className} />;
};

interface ToastProps {
  toast: ToastRecord;
}

/** One toast in the lab `Toaster`, styled as DS `Toast`, on the kernel toast part. Not exported. */
export const Toast = ({ toast }: ToastProps) => {
  const content = toastContent(toast.content);
  const variant = resolveToastVariant(content.variant, content.description);
  const isSimple = variant === 'simple';
  const closable = content.closable !== false;
  const icon = toastIcon(content.icon, toast.type);
  // DS's icon cross-fade: the previous icon fades out over the new one when the type changes.
  const iconKey = content.icon
    ? 'custom'
    : toast.type && toast.type !== 'default'
      ? toast.type
      : null;
  const [iconState, setIconState] = useState<{
    key: string | null;
    node: ReactNode;
    previous: ReactNode;
  }>({ key: iconKey, node: icon, previous: null });

  if (iconState.key !== iconKey) {
    setIconState({
      key: iconKey,
      node: icon,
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
    <ToastRoot
      value={toast.id}
      closable={closable}
      data-testid={toast.id}
      className={cn(toastVariants({ variant }))}
    >
      <TestIdProvider value={toast.id}>
        <div
          className={cn(
            'relative z-10 flex w-full gap-8',
            isSimple ? 'items-center' : 'items-start',
          )}
        >
          {icon && (
            <ToastIcon iconKey={iconKey} previous={iconState.previous}>
              {icon}
            </ToastIcon>
          )}

          <div
            className={cn(
              'flex flex-1',
              isSimple ? 'flex-row items-center gap-16' : 'flex-col gap-8',
            )}
          >
            <div className='flex-1 py-2'>
              {content.title && <ToastTitle variant={variant}>{content.title}</ToastTitle>}
              {!isSimple && content.description && (
                <ToastDescription>{content.description}</ToastDescription>
              )}
            </div>

            {content.actions}
          </div>

          {closable && <ToastClose />}
        </div>

        {toast.type !== 'loading' && <ToastProgress />}
      </TestIdProvider>
    </ToastRoot>
  );
};

Toast.displayName = 'Toast';
