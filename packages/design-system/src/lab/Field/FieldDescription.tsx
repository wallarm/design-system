import { type ComponentPropsWithRef, type FC, useContext } from 'react';
import {
  FieldDescription as DescriptionPart,
  FieldSetDescription,
} from '@wallarm-org/behaviors/react';
import { cn } from '../../utils/cn';
import { type TestableProps, useTestId } from '../../utils/testId';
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
    className: cn(
      'text-text-secondary text-sm font-normal leading-normal group-has-[[data-orientation=horizontal]]/field:text-balance',
      'nth-last-2:-mt-1 last:mt-0 [[data-variant=legend]+&]:mb-16',
    ),
  };

  // DS `(field ?? fieldset)`: the nearest Field first.
  if (field) return <DescriptionPart {...own} />;
  if (fieldSet) return <FieldSetDescription {...own} />;
  return <p {...own} id={id} />;
};

FieldDescription.displayName = 'FieldDescription';
