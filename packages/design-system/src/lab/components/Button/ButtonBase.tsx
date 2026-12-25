import type { FC } from 'react';

import { ButtonRoot, type ButtonRootProps, useMergedRef } from '@wallarm-org/behaviors/react';

import type { ButtonBaseProps as DsButtonBaseProps } from '../../../components/ButtonBase';
import { Loader } from '../../../components/Loader';
import { buttonBasePartRecipe } from '../../../recipes';
import { cn } from '../../../utils/cn';
import { hasNonTextEnd } from '../../../utils/hasNonTextEnd';
import { isIconOnly } from '../../../utils/isIconOnly';

/**
 * The DS `ButtonBaseProps` for a `button` without `as` (use `asChild`), plus the primitive's
 * `focusableWhenDisabled`. `onClick` may return a Promise: the button is pending until it settles.
 */
export type ButtonBaseProps = Omit<DsButtonBaseProps<'button'>, 'as' | 'onClick'> & {
  /** Keeps a disabled button in the tab order with `aria-disabled`. Defaults to `false` (native). */
  focusableWhenDisabled?: boolean;
  onClick?: ButtonRootProps['onClick'];
};

/**
 * The DS `ButtonBase` on the behaviors `button` primitive (`ButtonRoot`). `disabled` stays native;
 * `loading` is the primitive's `pending` (`aria-busy`, `aria-disabled`, focus kept, presses
 * refused) instead of native disabled, and keeps `data-loading` and the Loader over the hidden
 * label. `type` is `submit` unless given, the native default the DS keeps (the primitive's is
 * `button`). Classes: `buttonBasePartRecipe`, the DS classes plus the `aria-disabled` look.
 */
export const ButtonBase: FC<ButtonBaseProps> = ({
  size = 'large',
  loading = false,
  disabled = false,
  asChild = false,
  fullWidth = false,
  type,
  children,
  className,
  ref,
  onClick,
  ...props
}) => {
  // The DS ref is an `HTMLElement` one; the part's is the `<button>`'s, which it takes.
  const rootRef = useMergedRef<HTMLElement>(ref, undefined);
  return (
    <ButtonRoot
      {...props}
      ref={rootRef}
      asChild={asChild}
      disabled={disabled}
      pending={loading}
      type={type ?? 'submit'}
      onClick={onClick}
      data-loading={loading ? 'true' : undefined}
      className={cn(
        buttonBasePartRecipe({
          size,
          iconOnly: isIconOnly(children),
          hasNonTextEnd: hasNonTextEnd(children),
          fullWidth,
          loading,
          pressable: !disabled && !loading,
        }),
        className,
      )}
    >
      {loading ? (
        <>
          <span className='items-center justify-center opacity-0'>{children}</span>

          <span className='absolute top-0 right-0 bottom-0 left-0 flex h-full w-full items-center justify-center'>
            <Loader size='md' />
          </span>
        </>
      ) : (
        children
      )}
    </ButtonRoot>
  );
};

ButtonBase.displayName = 'ButtonBase';
