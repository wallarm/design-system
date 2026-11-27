import { type ComponentPropsWithRef, type FC, useContext } from 'react';
import { FieldLabel as LabelPart } from '@wallarm-org/behaviors/react';
import { cn } from '../../utils/cn';
import { type TestableProps, useTestId } from '../../utils/testId';
import { FieldPartIds, useConsumerPartId, useField } from './FieldContext';

export type FieldLabelProps = ComponentPropsWithRef<'label'> &
  TestableProps & { asChild?: boolean };

/** The Field's `<label>`, naming its control; a plain label outside a Field (or in a fieldset-mode one). */
export const FieldLabel: FC<FieldLabelProps> = ({
  asChild,
  id,
  'data-testid': _consumer,
  ...props
}) => {
  const testId = useTestId('label');
  const field = useField();
  const setPartId = useContext(FieldPartIds);
  useConsumerPartId(field && setPartId, 'label', id);
  // components/Field/FieldLabel.tsx, verbatim (its dead `group-data-[disabled=true]`, R61).
  const own = {
    ...props,
    'data-testid': testId,
    'data-slot': 'field-label',
    className: cn(
      'group/field-label flex w-fit gap-4 text-sm text-text-primary font-medium leading-snug group-data-[disabled=true]/field:opacity-50',
      'has-[>[data-slot=field]]:w-full has-[>[data-slot=field]]:rounded-8 has-[>[data-slot=field]]:border [&>[data-slot=field]]:p-4',
    ),
  };

  return field ? <LabelPart {...own} asChild={asChild} /> : <label {...own} id={id} />;
};

FieldLabel.displayName = 'FieldLabel';
