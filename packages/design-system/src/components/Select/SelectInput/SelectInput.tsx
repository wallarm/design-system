import type { FC } from 'react';
import { useMemo } from 'react';

import { Select as ArkUiSelect, useSelectContext } from '@ark-ui/react/select';

import { cn } from '../../../utils/cn';
import { OverflowList } from '../../OverflowList';
import { selectInputVariants } from '../classes';
import { SelectArrow } from '../SelectArrow';
import { SelectValueText, type SelectValueTextProps } from '../SelectValueText';
import { SelectInputClear } from './SelectInputClear';
import { SelectInputItemRenderer } from './SelectInputItemRenderer';
import { createSelectInputOverflowRenderer } from './SelectInputOverflowRenderer';

interface SelectInputBaseProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  'children' | 'color'
> {
  'data-testid'?: string;
  size?: 'small' | 'medium' | 'default' | 'inline-edit';
}

type SelectInputProps = SelectInputBaseProps & Pick<SelectValueTextProps, 'placeholder'>;

export const SelectInput: FC<SelectInputProps> = ({
  placeholder = 'Choose...',
  size = 'default',
  className,
  ...rest
}) => {
  const { selectedItems, disabled, multiple } = useSelectContext();

  const isEmpty = selectedItems.length <= 0;
  const overflowRenderer = useMemo(() => createSelectInputOverflowRenderer(size), [size]);

  return (
    <ArkUiSelect.Control className='w-full max-w-full'>
      <ArkUiSelect.Trigger asChild>
        <div
          {...rest}
          className={cn(
            selectInputVariants({ empty: isEmpty, multiple, size }),
            'w-full max-w-full gap-8',
            className,
          )}
          tabIndex={disabled ? -1 : 0}
        >
          {multiple && !isEmpty ? (
            <OverflowList
              className='flex h-full flex-1 items-center gap-4 overflow-hidden pl-6'
              items={selectedItems}
              itemRenderer={item => (
                <SelectInputItemRenderer key={item.value} item={item} size={size} />
              )}
              overflowRenderer={overflowRenderer}
            />
          ) : (
            <SelectValueText placeholder={placeholder} />
          )}

          <SelectInputClear />

          <SelectArrow className='text-icon-secondary' />
        </div>
      </ArkUiSelect.Trigger>
    </ArkUiSelect.Control>
  );
};

SelectInput.displayName = 'SelectInput';
