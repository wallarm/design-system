import {
  type ComponentType,
  cloneElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from 'react';
import { cva } from 'class-variance-authority';
import type { ToastRecord } from '@wallarm-org/behaviors';
import { ToastRoot } from '@wallarm-org/behaviors/react';
import { Loader } from '../../components/Loader';
import { ToastIcon } from '../../components/Toast/ToastIcon';
import { CircleCheck, Info, OctagonAlert, type SvgIconProps, TriangleAlert } from '../../icons';
import { cn } from '../../utils/cn';
import { TestIdProvider } from '../../utils/testId';
import { ToastClose } from './ToastClose';
import { ToastDescription } from './ToastDescription';
import { ToastProgress } from './ToastProgress';
import { ToastTitle } from './ToastTitle';
import { resolveToastVariant, type ToastContent } from './toasterApi';

const toastVariants = cva(
  'group relative flex min-w-[256px] max-w-[560px] items-start gap-12 rounded-16 bg-component-toast-bg text-text-primary-alt p-12 pl-16 shadow-lg transition-all',
  {
    variants: {
      variant: {
        extended: 'flex-col',
        simple: 'flex-row items-center',
      },
    },
    defaultVariants: {
      variant: 'simple',
    },
  },
);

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
    return cloneElement(icon as ReactElement<{ className?: string; size?: string }>, {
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
  toast: ToastRecord<ToastContent>;
}

/** One toast in the lab `Toaster`, styled as DS `Toast`, on the kernel toast part. Not exported. */
export const Toast = ({ toast }: ToastProps) => {
  const { content } = toast;
  const variant = resolveToastVariant(content.variant, content.description);
  const isSimple = variant === 'simple';
  const closable = content.closable !== false;
  const icon = toastIcon(content.icon, toast.type);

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
            'flex w-full gap-8 relative z-10',
            isSimple ? 'items-center' : 'items-start',
          )}
        >
          {icon && <ToastIcon>{icon}</ToastIcon>}

          <div
            className={cn(
              'flex-1 flex',
              isSimple ? 'flex-row gap-16 items-center' : 'flex-col gap-8',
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

        {toast.type !== 'loading' && (
          <ToastProgress
            id={toast.id}
            duration={toast.duration}
            closed={toast.state === 'closed'}
          />
        )}
      </TestIdProvider>
    </ToastRoot>
  );
};

Toast.displayName = 'Toast';
