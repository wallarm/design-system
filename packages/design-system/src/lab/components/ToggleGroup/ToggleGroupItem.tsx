import type { ComponentPropsWithRef, FC } from 'react';

import { ToggleGroupItem as ItemPart, useToggleGroupState } from '@wallarm-org/behaviors/react';

import { buttonBaseVariants } from '../../../components/ButtonBase/classes';
import { Loader } from '../../../components/Loader';
import { toggleButtonRecipe } from '../../../recipes';
import { cn } from '../../../utils/cn';
import { hasNonTextEnd } from '../../../utils/hasNonTextEnd';
import { isIconOnly } from '../../../utils/isIconOnly';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { useToggleGroupContext } from './ToggleGroupContext';

export interface ToggleGroupItemProps
  extends Omit<ComponentPropsWithRef<'button'>, 'value'>, TestableProps {
  /** Its key in the group's value. */
  value: string;
  disabled?: boolean;
  /** A loader over the kept label; the item is disabled meanwhile (as ToggleButton). */
  loading?: boolean;
  asChild?: boolean;
}

/**
 * A toggle button of the group: a native `<button aria-pressed>`, which takes `ref` and every prop.
 * Inside a lab `Toolbar` it joins the toolbar's tab stop and arrows (the group's `scope`).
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

  return (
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
          pressable: !(disabled || loading),
        }),
        toggleButtonRecipe({ variant, color, active: pressed }),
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

ToggleGroupItem.displayName = 'ToggleGroupItem';
