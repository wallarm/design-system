import type { FC } from 'react';
import { useTestId } from '../../../utils/testId';
import { NumberInput, type NumberInputProps } from '../NumberInput';
import { useInlineEdit } from './InlineEditContext';

export type InlineEditNumberProps = Omit<NumberInputProps, 'value' | 'onValueChange' | 'invalid'>;

/** The draft stays a string, as in DS: `''` is no number. */
export const InlineEditNumber: FC<InlineEditNumberProps> = ({
  size = 'inline-edit',
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('input', testIdProp);
  const { value, setValue, invalid } = useInlineEdit<string>();
  const handleValueChange = (next: number | null) => setValue(next === null ? '' : String(next));
  return (
    <NumberInput
      {...props}
      data-testid={testId}
      value={value === '' || value == null ? null : Number(value)}
      onValueChange={handleValueChange}
      invalid={invalid}
      size={size}
    />
  );
};

InlineEditNumber.displayName = 'InlineEditNumber';
