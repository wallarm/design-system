import { type MouseEvent, type ReactNode } from 'react';

import { cva, type VariantProps } from 'class-variance-authority';

import { ChevronDown } from '../../icons';
import { cn } from '../../utils/cn';
import { useTestId } from '../../utils/testId';
import { Button, type ButtonProps } from '../Button';
import { useSpoilerContext } from './SpoilerContext';

const triggerVariants = cva('', {
  variants: { align: { start: 'self-start', center: 'self-center', end: 'self-end' } },
  defaultVariants: { align: 'start' },
});
export type SpoilerTriggerProps = Omit<ButtonProps, 'asChild' | 'as' | 'loading' | 'type'> &
  VariantProps<typeof triggerVariants> & { showLabel?: ReactNode; hideLabel?: ReactNode };

export const SpoilerTrigger = ({
  showLabel = 'Show more',
  hideLabel = 'Show less',
  align,
  variant = 'ghost',
  color = 'neutral',
  size = 'small',
  className,
  children,
  onClick,
  'data-testid': testIdProp,
  ...props
}: SpoilerTriggerProps) => {
  const context = useSpoilerContext();
  const testId = useTestId('trigger', testIdProp);
  if (!context?.overflowing) return null;
  return (
    <Button
      {...props}
      type='button'
      variant={variant}
      color={color}
      size={size}
      className={cn(triggerVariants({ align }), className)}
      data-slot='spoiler-trigger'
      data-testid={testId}
      data-state={context.open ? 'open' : 'closed'}
      aria-expanded={context.open}
      aria-controls={context.contentId}
      onClick={(event: MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        if (
          context.open &&
          context.rootRef.current &&
          context.rootRef.current.getBoundingClientRect().top < 0
        ) {
          context.rootRef.current.scrollIntoView({ block: 'start', behavior: 'instant' });
        }
        context.setOpen(!context.open);
      }}
    >
      {children ?? (
        <>
          <span className='grid'>
            <span
              aria-hidden={context.open}
              className={cn(
                'col-start-1 row-start-1 transition-opacity duration-fade ease-out',
                context.open && 'opacity-0',
              )}
            >
              {showLabel}
            </span>
            <span
              aria-hidden={!context.open}
              className={cn(
                'col-start-1 row-start-1 transition-opacity duration-fade ease-out',
                !context.open && 'opacity-0',
              )}
            >
              {hideLabel}
            </span>
          </span>
          <ChevronDown
            aria-hidden
            size='sm'
            className={cn(
              'transition-transform duration-panel ease-panel motion-reduce:transition-none',
              context.open && 'rotate-180',
            )}
          />
        </>
      )}
    </Button>
  );
};
SpoilerTrigger.displayName = 'SpoilerTrigger';
