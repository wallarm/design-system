import type { ComponentPropsWithRef, FC } from 'react';
import { cva } from 'class-variance-authority';
import {
  ToggleGroupItem as ItemPart,
  ToolbarItem as ToolbarItemPart,
  useToggleGroupState,
  useToolbarState,
} from '@wallarm-org/behaviors/react';
import { buttonBaseVariants } from '../../components/ButtonBase/classes';
import { Loader } from '../../components/Loader';
import { cn } from '../../utils/cn';
import { hasNonTextEnd } from '../../utils/hasNonTextEnd';
import { isIconOnly } from '../../utils/isIconOnly';
import { type TestableProps, useTestId } from '../../utils/testId';
import { useToggleGroupContext } from './ToggleGroupContext';

// Copied from components/ToggleButton (file-private there): the pressed look is `active`.
const toggleButtonVariants = cva('disabled:opacity-50', {
  variants: {
    variant: {
      outline: 'border-1 disabled:opacity-50 not-focus:shadow-xs',
      ghost: 'bg-transparent border-1 border-transparent',
    },
    color: {
      brand: '',
      neutral: 'focus-visible:ring-focus-primary data-[focus=true]:ring-focus-primary',
    },
    active: {
      true: '',
      false: '',
    },
  },
  compoundVariants: [
    // region --- Neutral
    {
      color: 'neutral',
      variant: 'outline',
      active: false,
      className:
        'border-1 border-border-primary bg-component-outline-button-bg overlay hover:overlay-states-primary-hover active:overlay-states-primary-pressed',
    },
    {
      color: 'neutral',
      variant: 'outline',
      active: true,
      className:
        'border-border-primary bg-component-outline-button-bg overlay overlay-states-primary-active text-text-primary hover:overlay-states-primary-hover active:overlay-states-primary-pressed',
    },
    {
      color: 'neutral',
      variant: 'ghost',
      active: false,
      className:
        'bg-transparent border-1 border-transparent hover:bg-states-primary-hover active:bg-states-primary-pressed focus-visible:border-border-primary focus-visible:bg-component-outline-button-bg data-[focus=true]:border-border-primary data-[focus=true]:bg-component-outline-button-bg',
    },
    {
      color: 'neutral',
      variant: 'ghost',
      active: true,
      className:
        'overlay bg-states-primary-active text-text-primary hover:bg-states-primary-hover active:bg-states-primary-pressed',
    },
    // endregion

    // region --- Brand
    {
      color: 'brand',
      variant: 'outline',
      active: false,
      className:
        'border-border-primary bg-component-outline-button-bg overlay text-text-primary hover:overlay-states-primary-hover active:overlay-states-primary-pressed focus-visible:ring-focus-primary data-[focus=true]:ring-focus-primary',
    },
    {
      color: 'brand',
      variant: 'outline',
      active: true,
      className:
        'border-border-brand bg-component-outline-button-bg overlay overlay-states-brand-active text-text-brand hover:overlay-states-brand-hover active:overlay-states-brand-pressed focus-visible:ring-focus-brand data-[focus=true]:ring-focus-brand',
    },
    {
      color: 'brand',
      variant: 'ghost',
      active: false,
      className:
        'hover:bg-states-primary-hover active:bg-states-primary-pressed focus-visible:border-border-primary focus-visible:ring-focus-primary focus-visible:bg-component-outline-button-bg data-[focus=true]:border-border-primary data-[focus=true]:ring-focus-primary data-[focus=true]:bg-component-outline-button-bg',
    },
    {
      color: 'brand',
      variant: 'ghost',
      active: true,
      className:
        'bg-states-brand-active overlay text-text-brand hover:bg-states-brand-hover active:bg-states-brand-pressed disabled:bg-states-brand-default-alt focus-visible:ring-focus-brand data-[focus=true]:ring-focus-brand',
    },
    // endregion
  ],
});

export interface ToggleGroupItemProps
  extends Omit<ComponentPropsWithRef<'button'>, 'value'>,
    TestableProps {
  /** Its key in the group's value. */
  value: string;
  disabled?: boolean;
  /** A loader over the kept label; the item is disabled meanwhile (as ToggleButton). */
  loading?: boolean;
  asChild?: boolean;
}

/**
 * A toggle button of the group: a native `<button aria-pressed>`, which takes `ref` and every prop.
 * Inside a lab `Toolbar` it is also a toolbar item, so the toolbar's arrows reach it.
 */
export const ToggleGroupItem: FC<ToggleGroupItemProps> = ({
  value,
  disabled = false,
  loading = false,
  asChild = false,
  className,
  children,
  'data-testid': ownTestId,
  ...props
}) => {
  const { variant, color, size } = useToggleGroupContext();
  const testId = useTestId('item', ownTestId);
  const pressed = useToggleGroupState(state => [state.value].flat().includes(value)) ?? false;
  const groupDisabled = useToggleGroupState(state => state.disabled) ?? false;
  const inToolbar = useToolbarState(() => true) ?? false;

  const item = (
    <ItemPart
      {...props}
      value={value}
      disabled={disabled || loading}
      asChild={asChild}
      data-testid={testId}
      data-loading={loading ? 'true' : undefined}
      className={cn(
        buttonBaseVariants({
          size,
          iconOnly: isIconOnly(children),
          hasNonTextEnd: hasNonTextEnd(children),
          fullWidth: false,
          loading,
        }),
        toggleButtonVariants({ variant, color, active: pressed }),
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
  return inToolbar ? (
    // The toolbar item lends its tab stop, arrows and disabled skip; the toggle item's own
    // attributes (data-slot, aria-pressed) win on the merged button.
    <ToolbarItemPart asChild disabled={groupDisabled || disabled || loading}>
      {item}
    </ToolbarItemPart>
  ) : (
    item
  );
};

ToggleGroupItem.displayName = 'ToggleGroupItem';
