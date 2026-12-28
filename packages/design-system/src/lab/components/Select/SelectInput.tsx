import type { FC, HTMLAttributes } from 'react';

import { SelectTrigger, useSelectState } from '@wallarm-org/behaviors/react';

import { selectInputVariants } from '../../../components/Select/classes';
import { cn } from '../../../utils/cn';
import { definedProps } from '../Field/FieldContext';
import { useSelectContext, useSelectedItems } from './SelectContext';
import { SelectInputClear, SelectInputTags } from './SelectInputTags';
import {
  SelectArrow,
  SelectControl,
  SelectValueText,
  type SelectValueTextProps,
} from './SelectTriggerParts';

export interface SelectInputProps
  extends
    Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color' | 'id'>,
    Pick<SelectValueTextProps, 'placeholder'> {
  'data-testid'?: string;
  size?: 'small' | 'medium' | 'default' | 'inline-edit';
}

const view = (state: { disabled: boolean; fieldsetDisabled: boolean; multiple: boolean }) => ({
  disabled: state.disabled || state.fieldsetDisabled,
  multiple: state.multiple,
});

/**
 * The field-shaped trigger (a focusable `div` combobox): the selected labels, or with `multiple`
 * the selected items as chips that fold into "+N", plus a clear button and a chevron.
 */
export const SelectInput: FC<SelectInputProps> = ({
  placeholder = 'Choose...',
  size = 'default',
  className,
  ...rest
}) => {
  const { disabled, multiple } = useSelectState(view) ?? { disabled: false, multiple: false };
  const { trigger, controlRef } = useSelectContext();
  const selectedItems = useSelectedItems();
  const isEmpty = selectedItems.length <= 0;

  return (
    <SelectControl className='w-full max-w-full'>
      <SelectTrigger asChild ref={controlRef}>
        <div
          {...trigger}
          {...definedProps(rest)}
          className={cn(
            selectInputVariants({ empty: isEmpty, multiple, size }),
            'w-full max-w-full gap-8',
            className,
          )}
          tabIndex={disabled ? -1 : 0}
        >
          {multiple && !isEmpty ? (
            <SelectInputTags items={selectedItems} size={size} />
          ) : (
            <SelectValueText placeholder={placeholder} />
          )}

          <SelectInputClear />

          <SelectArrow className='text-icon-secondary' />
        </div>
      </SelectTrigger>
    </SelectControl>
  );
};

SelectInput.displayName = 'SelectInput';
