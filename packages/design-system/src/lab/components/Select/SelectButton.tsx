import type { FC } from 'react';

import { SelectTrigger, useSelectState } from '@wallarm-org/behaviors/react';

import { Button, type ButtonProps } from '../../../components/Button';
import { useTestId } from '../../../utils/testId';
import { definedProps } from '../Field/FieldContext';
import { useSelectContext } from './SelectContext';
import {
  SelectArrow,
  SelectControl,
  SelectValueIcon,
  SelectValueText,
  type SelectValueTextProps,
} from './SelectTriggerParts';

export type SelectButtonSize = 'small' | 'medium' | 'default' | 'inline-edit';

// components/Select/SelectButton: Select's 24/32/36/28px scale onto Button's.
const SELECT_BUTTON_SIZE_MAP: Record<SelectButtonSize, ButtonProps['size']> = {
  small: 'small',
  medium: 'medium',
  default: 'large',
  'inline-edit': 'inline-edit',
};

export interface SelectButtonVariantProps {
  variant?: Exclude<ButtonProps['variant'], 'primary'>;
  color?: Exclude<ButtonProps['color'], 'destructive'>;
  size?: SelectButtonSize;
}

export type SelectButtonProps = Omit<
  ButtonProps,
  'variant' | 'color' | 'size' | 'disabled' | 'id' | 'as'
> &
  SelectButtonVariantProps &
  SelectValueTextProps;

const isOff = (state: { disabled: boolean; fieldsetDisabled: boolean }) =>
  state.disabled || state.fieldsetDisabled;

/** The button-shaped trigger: the selected icon and labels (or the placeholder) and a chevron. */
export const SelectButton: FC<SelectButtonProps> = ({
  placeholder = 'Choose...',
  variant = 'outline',
  color = 'neutral',
  size = 'default',
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('button', testIdProp);
  const { loading, trigger, controlRef } = useSelectContext();
  const disabled = useSelectState(isOff) ?? false;

  return (
    <SelectControl>
      <SelectTrigger asChild ref={controlRef}>
        <Button
          {...trigger}
          {...definedProps(props)}
          data-testid={testId}
          variant={variant}
          color={color}
          size={SELECT_BUTTON_SIZE_MAP[size]}
          loading={loading}
          disabled={disabled}
          fullWidth
        >
          <SelectValueIcon />

          <SelectValueText placeholder={placeholder} />

          <SelectArrow />
        </Button>
      </SelectTrigger>
    </SelectControl>
  );
};

SelectButton.displayName = 'SelectButton';
