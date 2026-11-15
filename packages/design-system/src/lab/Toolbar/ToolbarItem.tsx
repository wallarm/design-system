import type { ComponentPropsWithRef, FC } from 'react';
import { cva } from 'class-variance-authority';
import { ToolbarItem as ItemPart } from '@wallarm-org/behaviors/react';
import { buttonBaseVariants } from '../../components/ButtonBase/classes';
import { Loader } from '../../components/Loader';
import { cn } from '../../utils/cn';
import { hasNonTextEnd } from '../../utils/hasNonTextEnd';
import { isIconOnly } from '../../utils/isIconOnly';
import { type TestableProps, useTestId } from '../../utils/testId';

// Copied from components/Button (file-private there).
const buttonVariants = cva('', {
  variants: {
    variant: {
      primary: 'not-focus:shadow-xs',
      outline: 'not-focus:shadow-xs',
      ghost: '',
      secondary: '',
    },
    color: {
      brand: 'focus-visible:ring-focus-brand data-[focus=true]:ring-focus-brand',
      neutral:
        'text-text-primary disabled:opacity-50 focus-visible:ring-focus-primary data-[focus=true]:ring-focus-primary',
      'neutral-alt':
        'text-text-primary-alt disabled:opacity-50 focus-visible:ring-focus-primary data-[focus=true]:ring-focus-primary',
      destructive: 'focus-visible:ring-focus-destructive data-[focus=true]:ring-focus-destructive',
    },
  },
  compoundVariants: [
    // region --- Brand
    {
      color: 'brand',
      variant: 'primary',
      className:
        'bg-bg-fill-brand text-text-primary-alt overlay hover:not-disabled:overlay-states-on-fill-hover active:not-disabled:overlay-states-on-fill-pressed disabled:overlay-states-on-fill-disabled',
    },
    {
      color: 'brand',
      variant: 'ghost',
      className:
        'bg-transparent text-text-brand hover:not-disabled:bg-states-brand-hover active:not-disabled:bg-states-brand-pressed disabled:bg-states-brand-default-alt disabled:opacity-50',
    },
    {
      color: 'brand',
      variant: 'secondary',
      className:
        'bg-states-brand-default-alt text-text-brand hover:not-disabled:bg-states-brand-hover active:not-disabled:bg-states-brand-pressed disabled:bg-states-brand-default-alt disabled:opacity-50',
    },
    // endregion

    // region --- Neutral
    {
      color: 'neutral',
      variant: 'outline',
      className:
        'border-1 border-border-primary bg-component-outline-button-bg overlay hover:not-disabled:overlay-states-primary-hover active:not-disabled:overlay-states-primary-pressed',
    },
    {
      color: 'neutral',
      variant: 'ghost',
      className:
        'bg-transparent border-1 border-transparent hover:not-disabled:bg-states-primary-hover active:not-disabled:bg-states-primary-pressed focus-visible:border-border-primary data-[focus=true]:border-border-primary data-[state=open]:bg-states-primary-hover data-[state=open]:ring-0 data-[state=open]:border-transparent',
    },
    {
      color: 'neutral',
      variant: 'secondary',
      className:
        'bg-states-primary-default-alt hover:not-disabled:bg-states-primary-hover active:not-disabled:bg-states-primary-pressed',
    },
    // endregion

    // region --- Neutral Alt
    {
      color: 'neutral-alt',
      variant: 'outline',
      className:
        'border-1 border-border-primary bg-component-outline-button-bg overlay hover:overlay-states-primary-alt-hover active:overlay-states-primary-alt-pressed',
    },
    {
      color: 'neutral-alt',
      variant: 'ghost',
      className:
        'bg-transparent border-1 border-transparent hover:bg-states-primary-alt-hover active:bg-states-primary-alt-pressed focus-visible:border-border-primary data-[focus=true]:border-border-primary',
    },
    {
      color: 'neutral-alt',
      variant: 'secondary',
      className:
        'bg-states-primary-alt-default-alt hover:bg-states-primary-alt-hover active:bg-states-primary-alt-pressed',
    },
    // endregion

    // region --- Destructive
    {
      color: 'destructive',
      variant: 'primary',
      className:
        'bg-bg-fill-danger text-text-primary-alt overlay hover:not-disabled:overlay-states-on-fill-hover active:not-disabled:overlay-states-on-fill-pressed disabled:overlay-states-on-fill-disabled',
    },
    {
      color: 'destructive',
      variant: 'outline',
      className:
        'border-1 border-border-danger bg-component-outline-button-bg text-text-danger overlay hover:not-disabled:overlay-states-danger-hover active:not-disabled:overlay-states-danger-pressed disabled:opacity-50',
    },
    {
      color: 'destructive',
      variant: 'ghost',
      className:
        'bg-transparent text-text-danger hover:not-disabled:bg-states-danger-hover active:not-disabled:bg-states-danger-pressed disabled:bg-states-danger-default-alt disabled:opacity-50',
    },
    {
      color: 'destructive',
      variant: 'secondary',
      className:
        'bg-states-danger-default-alt text-text-danger hover:not-disabled:bg-states-danger-hover active:not-disabled:bg-states-danger-pressed disabled:opacity-50',
    },
    // endregion
  ],
});

export interface ToolbarItemProps
  extends Omit<ComponentPropsWithRef<'button'>, 'color' | 'value'>,
    TestableProps {
  variant?: 'primary' | 'outline' | 'ghost' | 'secondary';
  color?: 'brand' | 'neutral' | 'neutral-alt' | 'destructive';
  size?: 'small' | 'medium' | 'large' | 'inline-edit';
  fullWidth?: boolean;
  /** A loader over the kept label; the item is disabled meanwhile (as Button). */
  loading?: boolean;
  disabled?: boolean;
  /** Renders the child (a link, another control) as the item, with the button look. */
  asChild?: boolean;
}

/** A toolbar control drawn like `Button`: a `<button type="button">` (or the `asChild` element). */
export const ToolbarItem: FC<ToolbarItemProps> = ({
  variant = 'primary',
  color = 'brand',
  size = 'large',
  fullWidth = false,
  loading = false,
  disabled = false,
  asChild = false,
  className,
  children,
  'data-testid': ownTestId,
  ...props
}) => {
  const testId = useTestId('item', ownTestId);
  return (
    <ItemPart
      type={asChild ? undefined : 'button'}
      {...props}
      disabled={disabled || loading}
      asChild={asChild}
      data-testid={testId}
      data-loading={loading ? 'true' : undefined}
      className={cn(
        buttonBaseVariants({
          size,
          iconOnly: isIconOnly(children),
          hasNonTextEnd: hasNonTextEnd(children),
          fullWidth,
          loading,
        }),
        buttonVariants({ variant, color }),
        className,
      )}
    >
      {loading && !asChild ? (
        // ButtonBase's loading markup: the label keeps its footprint under the loader.
        <>
          <span className='items-center justify-center opacity-0'>{children}</span>
          <span className='flex items-center justify-center w-full h-full absolute top-0 right-0 bottom-0 left-0'>
            <Loader size='md' />
          </span>
        </>
      ) : (
        children
      )}
    </ItemPart>
  );
};

ToolbarItem.displayName = 'ToolbarItem';
