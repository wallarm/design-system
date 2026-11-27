import type { ComponentPropsWithRef, FC } from 'react';
import { FieldSetLegend } from '@wallarm-org/behaviors/react';
import { cn } from '../../utils/cn';
import { type TestableProps, useTestId } from '../../utils/testId';
import { useFieldSet } from './FieldContext';

export interface FieldLegendProps extends ComponentPropsWithRef<'legend'>, TestableProps {
  variant?: 'legend' | 'label';
}

/** The `<legend>`; in a fieldset-mode Field it takes the legend id the fieldset is labelled by (R59). */
export const FieldLegend: FC<FieldLegendProps> = ({
  variant = 'legend',
  'data-testid': _consumer,
  ...props
}) => {
  const testId = useTestId('legend');
  const fieldSet = useFieldSet();
  const own = {
    ...props,
    'data-testid': testId,
    'data-slot': 'field-legend',
    'data-variant': variant,
    className: cn(
      'font-medium text-text-primary',
      'data-[variant=legend]:text-lg',
      'data-[variant=label]:text-sm',
      '[&+[data-slot=field-group]]:mt-16',
    ),
  };

  return fieldSet ? <FieldSetLegend {...own} /> : <legend {...own} />;
};

FieldLegend.displayName = 'FieldLegend';
