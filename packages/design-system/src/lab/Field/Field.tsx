import { type FC, type HTMLAttributes, type Ref, useId, useState } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { FieldRoot, FieldSetRoot } from '@wallarm-org/behaviors/react';
import { checkContainCheckboxGroup } from '../../components/Field/utils';
import { cn } from '../../utils/cn';
import { type TestableProps, TestIdProvider } from '../../utils/testId';
import {
  FieldPartIds,
  type FieldPartSlot,
  FieldSetContext,
  type SetPartId,
  useFieldSet,
} from './FieldContext';

// components/Field/Field.tsx:9-31, verbatim (its dead `data-[invalid=true]` included, R61).
const fieldVariants = cva(
  'group/field flex gap-4 w-full min-w-0 data-[invalid=true]:text-text-danger',
  {
    variants: {
      orientation: {
        vertical: ['flex-col [&>*]:w-full [&>.sr-only]:w-auto'],
        horizontal: [
          'flex-row items-center',
          '[&>[data-slot=field-label]]:flex-auto',
          'has-[>[data-slot=field-content]]:[&>[role=checkbox],[role=radio]]:mt-px has-[>[data-slot=field-content]]:items-start',
        ],
        responsive: [
          '@md/field-group:flex-row @md/field-group:items-center @md/field-group:[&>*]:w-auto flex-col [&>*]:w-full [&>.sr-only]:w-auto',
          '@md/field-group:[&>[data-slot=field-label]]:flex-auto',
          '@md/field-group:has-[>[data-slot=field-content]]:items-start @md/field-group:has-[>[data-slot=field-content]]:[&>[role=checkbox],[role=radio]]:mt-px',
        ],
      },
    },
    defaultVariants: {
      orientation: 'vertical',
    },
  },
);

export interface FieldProps
  extends Omit<HTMLAttributes<HTMLElement>, 'className'>,
    VariantProps<typeof fieldVariants>,
    TestableProps {
  /** The control's id; the parts' ids derive from it (Ark's scheme). Default `useId()`. */
  id?: string;
  /** Default: an enclosing fieldset-mode Field's (R58). */
  disabled?: boolean;
  invalid?: boolean;
  readOnly?: boolean;
  required?: boolean;
  ref?: Ref<HTMLElement>;
}

/**
 * A `role="group"` tying a control to its FieldLabel, FieldDescription and FieldError, as DS Field
 * on Ark. With a direct CheckboxGroup child it is a `<fieldset>` instead, named by its FieldLegend.
 */
export const Field: FC<FieldProps> = ({
  id: ownId,
  orientation = 'vertical',
  disabled: ownDisabled,
  invalid = false,
  readOnly = false,
  required = false,
  children,
  'data-testid': testId,
  ref,
  ...props
}) => {
  const generated = useId();
  const id = ownId ?? generated;
  const enclosing = useFieldSet();
  const disabled = ownDisabled ?? enclosing?.disabled ?? false;
  // Consumer ids of the parts (`<FieldLabel id>`), which the ids below defer to.
  const [partIds, setPartIds] = useState<Partial<Record<FieldPartSlot, string>>>({});
  const setPartId: SetPartId = (slot, partId) =>
    setPartIds(prev => (prev[slot] === partId ? prev : { ...prev, [slot]: partId }));
  const common = {
    ...props,
    ref,
    role: 'group',
    'data-testid': testId,
    'data-slot': 'field',
    'data-orientation': orientation,
    className: cn(fieldVariants({ orientation })),
  };

  if (checkContainCheckboxGroup(children)) {
    // Ark's Fieldset reads only id, disabled and invalid; required and readOnly are not leaked (R59).
    const ids = {
      legend: partIds.legend ?? `fieldset::${id}::legend`,
      helperText: partIds.description ?? `fieldset::${id}::helper-text`,
      errorText: partIds.error ?? `fieldset::${id}::error-text`,
    };
    return (
      <TestIdProvider value={testId}>
        <FieldSetContext value={{ disabled, invalid, ids, setPartId }}>
          <FieldSetRoot
            {...(common as HTMLAttributes<HTMLFieldSetElement>)}
            disabled={disabled}
            invalid={invalid}
            ids={{
              legend: () => ids.legend,
              description: () => ids.helperText,
              error: () => ids.errorText,
            }}
          >
            {children}
          </FieldSetRoot>
        </FieldSetContext>
      </TestIdProvider>
    );
  }

  return (
    <TestIdProvider value={testId}>
      <FieldPartIds value={setPartId}>
        <FieldRoot
          {...(common as HTMLAttributes<HTMLDivElement>)}
          disabled={disabled}
          invalid={invalid}
          readOnly={readOnly}
          required={required}
          ids={{
            root: () => `field::${id}`,
            label: () => partIds.label ?? `field::${id}::label`,
            description: () => partIds.description ?? `field::${id}::helper-text`,
            error: () => partIds.error ?? `field::${id}::error-text`,
            control: () => id,
          }}
        >
          {children}
        </FieldRoot>
      </FieldPartIds>
    </TestIdProvider>
  );
};

Field.displayName = 'Field';
