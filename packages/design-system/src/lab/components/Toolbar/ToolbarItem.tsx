import type { ComponentPropsWithRef, FC } from 'react';

import { ToolbarItem as ItemPart } from '@wallarm-org/behaviors/react';

import { buttonVariants } from '../../../components/Button/classes';
import { buttonBaseVariants } from '../../../components/ButtonBase/classes';
import { Loader } from '../../../components/Loader';
import { cn } from '../../../utils/cn';
import { hasNonTextEnd } from '../../../utils/hasNonTextEnd';
import { isIconOnly } from '../../../utils/isIconOnly';
import { type TestableProps, useTestId } from '../../../utils/testId';

export interface ToolbarItemProps
  extends Omit<ComponentPropsWithRef<'button'>, 'color' | 'value'>, TestableProps {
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
  const isDisabled = disabled || loading;
  return (
    <ItemPart
      type={asChild ? undefined : 'button'}
      {...props}
      disabled={isDisabled}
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
          pressable: !isDisabled,
        }),
        buttonVariants({ variant, color }),
        className,
      )}
    >
      {loading && !asChild ? (
        // ButtonBase's loading markup: the label keeps its footprint under the loader.
        <>
          <span className='items-center justify-center opacity-0'>{children}</span>
          <span className='absolute top-0 right-0 bottom-0 left-0 flex h-full w-full items-center justify-center'>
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
