import type { ComponentPropsWithRef, FC } from 'react';
import { RadioGroupDescription as DescriptionPart } from '@wallarm-org/behaviors/react';
import { Text } from '../../../components/Text';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { useRadioGroupItemContext } from './RadioGroupContext';

export interface RadioGroupDescriptionProps
  extends Omit<ComponentPropsWithRef<'p'>, 'color'>,
    TestableProps {
  asChild?: boolean;
}

/** A second line under the label; the input is described by it. */
export const RadioGroupDescription: FC<RadioGroupDescriptionProps> = ({
  'data-testid': ownTestId,
  ...props
}) => {
  const { value, disabled } = useRadioGroupItemContext();
  const testId = useTestId('description', ownTestId);

  return (
    <Text asChild size='sm' weight='regular' color='secondary'>
      <DescriptionPart {...props} value={value} disabled={disabled} data-testid={testId} />
    </Text>
  );
};

RadioGroupDescription.displayName = 'RadioGroupDescription';
