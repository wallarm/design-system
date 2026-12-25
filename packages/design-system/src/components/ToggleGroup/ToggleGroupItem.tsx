import type { FC, Ref } from 'react';

import { ToggleGroup as ArkToggleGroup, useToggleGroupContext } from '@ark-ui/react/toggle-group';
import { cva } from 'class-variance-authority';

import { cn } from '../../utils/cn';
import { useTestId } from '../../utils/testId';
import { ButtonBase, type ButtonBaseProps } from '../ButtonBase';
import { toggleButtonVariants } from '../ToggleButton/classes';
import { useToggleGroupLook } from './ToggleGroupContext';

const toggleGroupItemVariants = cva('', {
  variants: {
    joined: {
      true: 'relative hover:z-1 focus-visible:z-2 active:not-disabled:scale-none data-[state=on]:z-1 data-[state=on]:focus-visible:z-2',
      false: '',
    },
    orientation: { horizontal: '', vertical: '' },
  },
  compoundVariants: [
    {
      joined: true,
      orientation: 'horizontal',
      className: 'not-first:-ms-px not-first:rounded-s-none not-last:rounded-e-none',
    },
    {
      joined: true,
      orientation: 'vertical',
      className: 'not-first:-mt-px not-first:rounded-t-none not-last:rounded-b-none',
    },
  ],
});

export interface ToggleGroupItemProps extends Omit<
  ButtonBaseProps,
  'as' | 'asChild' | 'size' | 'loading' | 'fullWidth' | 'value' | 'ref' | 'color'
> {
  value: string;
  ref?: Ref<HTMLButtonElement>;
}

/** An independently toggled button whose appearance is owned by ToggleGroup. */
export const ToggleGroupItem: FC<ToggleGroupItemProps> = ({
  value,
  disabled,
  children,
  className,
  ref,
  'data-testid': testIdProp,
  ...props
}) => {
  const { variant, color, size, attached, fullWidth, orientation } = useToggleGroupLook();
  const { value: selected } = useToggleGroupContext();
  const testId = useTestId('item', testIdProp);

  return (
    <ArkToggleGroup.Item {...props} ref={ref} value={value} disabled={disabled} asChild>
      <ButtonBase
        size={size}
        fullWidth={fullWidth}
        data-slot='toggle-group-item'
        data-testid={testId}
        className={cn(
          toggleButtonVariants({ variant, color, active: selected.includes(value) }),
          toggleGroupItemVariants({ joined: attached && variant === 'outline', orientation }),
          className,
        )}
      >
        {children}
      </ButtonBase>
    </ArkToggleGroup.Item>
  );
};

ToggleGroupItem.displayName = 'ToggleGroupItem';
