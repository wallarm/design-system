import type { FC } from 'react';

import { useTestId } from '../../../utils/testId';
import { Input, type InputProps } from '../Input';
import { useInlineEdit } from './InlineEditContext';

export type InlineEditInputProps = Omit<InputProps, 'value' | 'onChange' | 'invalid'>;

export const InlineEditInput: FC<InlineEditInputProps> = ({
  size = 'inline-edit',
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('input', testIdProp);
  const { value, setValue, invalid } = useInlineEdit();
  const handleChange: InputProps['onChange'] = event => setValue(event.target.value);
  return (
    <Input
      {...props}
      data-testid={testId}
      // oxlint-disable-next-line typescript/no-base-to-string -- the value is whatever the editors wrote; shown as String() reads it, as the DS twin
      value={value == null ? '' : String(value)}
      onChange={handleChange}
      invalid={invalid}
      size={size}
    />
  );
};

InlineEditInput.displayName = 'InlineEditInput';
