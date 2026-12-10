import type { ComponentPropsWithRef, FC } from 'react';
import { CheckboxDescription as DescriptionPart } from '@wallarm-org/behaviors/react';
import { Text } from '../../../components/Text';
import { type TestableProps, useTestId } from '../../../utils/testId';

export interface CheckboxDescriptionProps
  extends Omit<ComponentPropsWithRef<'p'>, 'color'>,
    TestableProps {
  asChild?: boolean;
}

/** A second line under the label; the input is described by it. */
export const CheckboxDescription: FC<CheckboxDescriptionProps> = ({
  'data-testid': ownTestId,
  ...props
}) => {
  const testId = useTestId('description', ownTestId);

  return (
    <Text asChild size='sm' weight='regular' color='secondary'>
      <DescriptionPart {...props} data-testid={testId} />
    </Text>
  );
};

CheckboxDescription.displayName = 'CheckboxDescription';
