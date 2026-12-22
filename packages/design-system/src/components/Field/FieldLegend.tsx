import type { FC, HTMLAttributes } from 'react';

import { useTestId } from '../../utils/testId';
import { fieldLegendClassNames } from './classes';

type FieldLegendNativeProps = HTMLAttributes<HTMLLegendElement>;

export interface FieldLegendBaseProps {
  variant?: 'legend' | 'label';
}

type FieldLegendProps = FieldLegendNativeProps & FieldLegendBaseProps;

export const FieldLegend: FC<FieldLegendProps> = ({ variant = 'legend', ...props }) => {
  const testId = useTestId('legend');

  return (
    <legend
      {...props}
      data-testid={testId}
      data-slot='field-legend'
      data-variant={variant}
      className={fieldLegendClassNames}
    />
  );
};

FieldLegend.displayName = 'FieldLegend';
