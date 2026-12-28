import { type ComponentPropsWithRef, type FC, useContext } from 'react';

import {
  FieldDescription as DescriptionPart,
  FieldSetDescription,
} from '@wallarm-org/behaviors/react';

import { fieldDescriptionClassNames } from '../../../components/Field/classes';
import { type TestableProps, useTestId } from '../../../utils/testId';
import {
  FieldPartIds,
  FieldSetContext,
  useConsumerPartId,
  useField,
  useFieldSet,
} from './FieldContext';

export type FieldDescriptionProps = ComponentPropsWithRef<'p'> & TestableProps;

/** Describes the Field's control (or a fieldset-mode Field); outside both it has no id and wires nothing. */
export const FieldDescription: FC<FieldDescriptionProps> = ({
  id,
  'data-testid': _consumer,
  ...props
}) => {
  const testId = useTestId('description');
  const field = useField();
  const fieldSet = useFieldSet();
  const setFieldId = useContext(FieldPartIds);
  const setFieldSetId = useContext(FieldSetContext)?.setPartId;
  useConsumerPartId(field ? setFieldId : fieldSet && setFieldSetId, 'description', id);
  const own = {
    ...props,
    'data-testid': testId,
    'data-slot': 'field-description',
    className: fieldDescriptionClassNames,
  };

  // DS `(field ?? fieldset)`: the nearest Field first.
  if (field) return <DescriptionPart {...own} />;
  if (fieldSet) return <FieldSetDescription {...own} />;
  return <p {...own} id={id} />;
};

FieldDescription.displayName = 'FieldDescription';
