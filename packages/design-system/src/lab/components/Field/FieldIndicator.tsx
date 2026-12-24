import type { FC } from 'react';

import { Text } from '../../../components/Text';
import { useTestId } from '../../../utils/testId';
import { useField } from './FieldContext';

/** `*` in a required Field, else `(Optional)`; outside a Field `(Optional)` (DS throws there, R61). */
export const FieldIndicator: FC = () => {
  const required = useField()?.required ?? false;
  const testId = useTestId('indicator');

  return (
    <Text size='sm' color={required ? 'danger' : 'secondary'} data-testid={testId}>
      {required ? '*' : '(Optional)'}
    </Text>
  );
};

FieldIndicator.displayName = 'FieldIndicator';
