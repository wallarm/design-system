import type { FC, HTMLAttributes } from 'react';

import { useFieldContext } from '@ark-ui/react/field';
import { useFieldsetContext } from '@ark-ui/react/fieldset';

import { useTestId } from '../../utils/testId';
import { fieldDescriptionClassNames } from './classes';

type FieldDescriptionProps = HTMLAttributes<HTMLParagraphElement>;

export const FieldDescription: FC<FieldDescriptionProps> = props => {
  const testId = useTestId('description');
  // Ark's helper-text props (id) let Field/Fieldset wire `aria-describedby`; none outside a Field.
  const field = useFieldContext();
  const fieldset = useFieldsetContext();
  const helperTextProps = (field ?? fieldset)?.getHelperTextProps();

  return (
    <p
      {...helperTextProps}
      {...props}
      data-testid={testId}
      data-slot='field-description'
      className={fieldDescriptionClassNames}
    />
  );
};

FieldDescription.displayName = 'FieldDescription';
