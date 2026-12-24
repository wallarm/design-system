import type { FC } from 'react';

import { useTestId } from '../../../utils/testId';
import { Textarea, type TextareaProps } from '../Textarea';
import { useInlineEdit } from './InlineEditContext';

export type InlineEditTextareaProps = Omit<TextareaProps, 'value' | 'onChange' | 'invalid'>;

export const InlineEditTextarea: FC<InlineEditTextareaProps> = ({
  size = 'inline-edit',
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('input', testIdProp);
  const { value, setValue, invalid } = useInlineEdit();
  const handleChange: TextareaProps['onChange'] = event => setValue(event.target.value);
  return (
    <Textarea
      {...props}
      data-testid={testId}
      value={value == null ? '' : String(value)}
      onChange={handleChange}
      invalid={invalid}
      size={size}
    />
  );
};

InlineEditTextarea.displayName = 'InlineEditTextarea';
