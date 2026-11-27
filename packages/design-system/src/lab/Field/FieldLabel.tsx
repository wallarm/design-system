import { type ComponentPropsWithRef, type FC, type ReactElement, useContext } from 'react';
import { FieldLabel as LabelPart, Slot } from '@wallarm-org/behaviors/react';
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

  if (field) return <LabelPart {...own} asChild={asChild} />;
  // Outside a Field (or in a fieldset-mode one) `asChild` still renders the child, as Ark's label.
  return asChild ? (
    <Slot {...own} id={id}>
      {own.children as ReactElement}
    </Slot>
  ) : (
    <label {...own} id={id} />
  );
};

FieldLabel.displayName = 'FieldLabel';
