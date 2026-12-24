import type { FC, HTMLAttributes, Ref } from 'react';

import { InputGroup as InputGroupPart } from '@wallarm-org/behaviors/react';
import type { VariantProps } from 'class-variance-authority';

import { inputGroupVariants } from '../../../components/InputGroup/classes';
import { cn } from '../../../utils/cn';
import { type TestableProps, TestIdProvider } from '../../../utils/testId';

export type InputGroupSize = NonNullable<VariantProps<typeof inputGroupVariants>['size']>;

export interface InputGroupProps extends HTMLAttributes<HTMLDivElement>, TestableProps {
  size?: InputGroupSize;
  /**
   * Lab: Escape in a filled field empties it when the group holds an `InputClear`, like a native
   * search field, before an open dialog or popup around it, which the next Escape closes. Defaults
   * to `true`.
   */
  clearOnEscape?: boolean;
  /** A composite's own `data-slot` (`search-input`), as the DS spreads it over the group's. */
  'data-slot'?: string;
  ref?: Ref<HTMLDivElement>;
}

/**
 * DS InputGroup on the behaviors `inputGroup` primitive: the DS group `div` (`role="group"`,
 * `data-size`, DS classes), where a press on the group's own text and icons focuses the field, as
 * DS's addon did, and the group marks the field's `data-filled`/`data-disabled`/`data-readonly`,
 * which no DS class reads.
 */
export const InputGroup: FC<InputGroupProps> = ({
  'data-testid': testId,
  'data-slot': dataSlot,
  size = 'default',
  clearOnEscape,
  className,
  ...props
}) => (
  <TestIdProvider value={testId}>
    <InputGroupPart
      clearOnEscape={clearOnEscape}
      dataSlot={dataSlot}
      data-testid={testId}
      data-size={size}
      role='group'
      className={cn(inputGroupVariants({ size }), className)}
      // Last, as DS spreads them: a consumer's `role` or `data-size` wins.
      {...props}
    />
  </TestIdProvider>
);

InputGroup.displayName = 'InputGroup';
