import { type ComponentPropsWithRef, type FC, useContext } from 'react';

import { FieldLabel as LabelPart, Slot } from '@wallarm-org/behaviors/react';

import { fieldLabelClassNames } from '../../../components/Field/classes';
import { type TestableProps, useTestId } from '../../../utils/testId';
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
  // Its dead `group-data-[disabled=true]` included (R61).
  const own = {
    ...props,
    'data-testid': testId,
    'data-slot': 'field-label',
    className: fieldLabelClassNames,
  };

  if (field) return <LabelPart {...own} asChild={asChild} />;
  // Outside a Field (or in a fieldset-mode one) `asChild` still renders the child, as Ark's label.
  return asChild ? (
    <Slot {...own} id={id}>
      {own.children}
    </Slot>
  ) : (
    // oxlint-disable-next-line jsx-a11y/label-has-associated-control -- a plain label outside a Field: the consumer's htmlFor or wrapped control arrives in the spread props
    <label {...own} id={id} />
  );
};

FieldLabel.displayName = 'FieldLabel';
