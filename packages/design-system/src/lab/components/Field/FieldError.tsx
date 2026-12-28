import { type ComponentPropsWithRef, type FC, useContext } from 'react';

import { FieldError as ErrorPart, FieldSetError } from '@wallarm-org/behaviors/react';

import { fieldErrorClassNames } from '../../../components/Field/classes';
import { Text } from '../../../components/Text';
import { OctagonAlert } from '../../../icons';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import {
  FieldPartIds,
  FieldSetContext,
  useConsumerPartId,
  useField,
  useFieldSet,
} from './FieldContext';

export type FieldErrorProps = ComponentPropsWithRef<'div'> & TestableProps;

/**
 * The Field's error message, `role="alert"`, always rendered; the control names it
 * (`aria-errormessage`) only while the Field is invalid. Outside a Field it has no id.
 */
export const FieldError: FC<FieldErrorProps> = ({
  children,
  id,
  'data-testid': _consumer,
  ...props
}) => {
  const testId = useTestId('error');
  const field = useField();
  const fieldSet = useFieldSet();
  const setFieldId = useContext(FieldPartIds);
  const setFieldSetId = useContext(FieldSetContext)?.setPartId;
  useConsumerPartId(field ? setFieldId : fieldSet && setFieldSetId, 'error', id);
  const own = {
    ...props,
    'data-testid': testId,
    role: 'alert',
    'data-slot': 'field-error',
    className: cn(
      fieldErrorClassNames,
      'transition-opacity duration-fade motion-reduce:transition-none starting:opacity-0',
    ),
    children: (
      <>
        <OctagonAlert size='md' className='my-2 self-start' />

        <Text size='sm' color='danger'>
          {children}
        </Text>
      </>
    ),
  };

  if (field) return <ErrorPart {...own} />;
  if (fieldSet) return <FieldSetError {...own} />;
  return <div {...own} id={id} />;
};

FieldError.displayName = 'FieldError';
