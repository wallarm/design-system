import type { FC } from 'react';

import { Field as ArkUiField } from '@ark-ui/react/field';

import { useTestId } from '../../utils/testId';
import { fieldLabelClassNames } from './classes';

type LabelProps = ArkUiField.LabelProps;

export const FieldLabel: FC<LabelProps> = props => {
  const testId = useTestId('label');

  return (
    <ArkUiField.Label
      {...props}
      data-testid={testId}
      data-slot='field-label'
      className={fieldLabelClassNames}
    />
  );
};

FieldLabel.displayName = 'FieldLabel';
