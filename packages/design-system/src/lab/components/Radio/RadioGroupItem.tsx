import type { ComponentPropsWithRef, FC, ReactNode } from 'react';

import {
  RadioGroupItemInput as InputPart,
  RadioGroupItem as ItemPart,
  TestIdProvider as PartsTestIdProvider,
} from '@wallarm-org/behaviors/react';
import { cva } from 'class-variance-authority';

import { cn } from '../../../utils/cn';
import { type TestableProps, TestIdProvider } from '../../../utils/testId';
import { RadioGroupItemContext, useRadioGroupVariant } from './RadioGroupContext';

export interface RadioGroupItemProps
  extends
    Omit<
      ComponentPropsWithRef<'input'>,
      | 'type'
      | 'checked'
      | 'defaultChecked'
      | 'value'
      | 'name'
      | 'required'
      | 'onChange'
      | 'children'
    >,
    TestableProps {
  /** Its key in the group's value and its form value. */
  value: string;
  disabled?: boolean;
  children?: ReactNode;
}

// components/Radio's item, with its `[data-part=description]` selectors on the data-slot.
const radioGroupItemVariants = cva(
  [
    // Layout ---- basic
    'items-center gap-x-8',
    // Layout ---- no Description
    '[&:not(:has([data-slot=radio-group-description]))]:flex',
    // Layout ---- with Description
    '[&:has([data-slot=radio-group-description])]:grid',
    '[&:has([data-slot=radio-group-description])]:grid-cols-[16px_auto]',
    '*:data-[slot=radio-group-description]:col-start-2 *:data-[slot=radio-group-description]:col-end-3',
    // Active
    '[&:not([data-disabled])]:cursor-pointer',
    // Disabled
    'data-disabled:cursor-not-allowed data-disabled:**:pointer-events-none',
  ],
  {
    variants: {
      // The box a card group draws around each item (components/RadioGroup's
      // `[&_[data-part=item]]:…` classes, on the item itself).
      card: {
        true: 'overlay rounded-8 border bg-bg-surface-2 py-12 pr-16 pl-12 transition-colors',
        false: '',
      },
    },
  },
);

/**
 * A radio: a `<label>` (layout: `className`, `style`, `data-testid`) holding the children and a
 * visually hidden native `<input type="radio">`, which takes `ref` and every other prop.
 */
export const RadioGroupItem: FC<RadioGroupItemProps> = ({
  value,
  disabled = false,
  className,
  style,
  children,
  'data-testid': testId,
  ...props
}) => {
  const variant = useRadioGroupVariant();

  return (
    <RadioGroupItemContext value={{ value, disabled }}>
      <TestIdProvider value={testId}>
        {/* The item's own test id is the base of its parts, as in components/Radio; none without one. */}
        <PartsTestIdProvider value={testId}>
          <ItemPart
            value={value}
            disabled={disabled}
            style={style}
            data-testid={testId}
            className={cn(radioGroupItemVariants({ card: variant === 'card' }), className)}
          >
            {children}
            <InputPart
              {...props}
              value={value}
              disabled={disabled}
              data-testid={testId && `${testId}--input`}
              className='sr-only'
            />
          </ItemPart>
        </PartsTestIdProvider>
      </TestIdProvider>
    </RadioGroupItemContext>
  );
};

RadioGroupItem.displayName = 'RadioGroupItem';
