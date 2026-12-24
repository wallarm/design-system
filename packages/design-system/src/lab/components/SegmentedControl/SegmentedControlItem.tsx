import type { ComponentPropsWithRef, FC, ReactNode } from 'react';

import {
  RadioGroupItemControl as ControlPart,
  RadioGroupItemInput as InputPart,
  RadioGroupItem as ItemPart,
  TestIdProvider as PartsTestIdProvider,
} from '@wallarm-org/behaviors/react';

import { segmentedControlItemClassNamesBase } from '../../../components/SegmentedControl/classes';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';

export interface SegmentedControlItemProps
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
  /** Its key in the value and its form value. */
  value: string;
  disabled?: boolean;
  children?: ReactNode;
}

// The shared recipe, its focus ring on the label while the label or its input shows focus. Ark
// draws it on the label only, so its ring vanishes once Space or a click focuses the input.
// Written out, so Tailwind's scanner sees the classes.
const itemClassNames = segmentedControlItemClassNamesBase.replace(
  'focus-visible:ring-3 focus-visible:ring-focus-primary focus-visible:outline-none',
  '[&:focus-visible,&:has(:focus-visible)]:ring-3 [&:focus-visible,&:has(:focus-visible)]:ring-focus-primary [&:focus-visible,&:has(:focus-visible)]:outline-none',
);

/**
 * A segment: a `<label>` (layout: `className`, `style`, `data-testid`) holding the children and a
 * visually hidden native `<input type="radio">`, which takes `ref` and every other prop.
 */
export const SegmentedControlItem: FC<SegmentedControlItemProps> = ({
  value,
  disabled = false,
  className,
  style,
  children,
  'data-testid': ownTestId,
  ...props
}) => {
  const testId = useTestId('item', ownTestId);

  return (
    // No derived test ids for the kernel parts: the label and the input get theirs here.
    <PartsTestIdProvider value={undefined}>
      <ItemPart
        value={value}
        disabled={disabled}
        style={style}
        data-testid={testId}
        className={cn(
          itemClassNames,
          // Hover state, unselected
          'hover:data-[state=unchecked]:not-data-disabled:text-text-primary',
          // Selected state
          'data-[state=checked]:text-text-primary',
          className,
        )}
      >
        {children}
        <ControlPart
          value={value}
          disabled={disabled}
          className='pointer-events-none absolute inset-0 opacity-0'
        />
        <InputPart
          {...props}
          value={value}
          disabled={disabled}
          data-testid={testId && `${testId}--input`}
          className='sr-only'
        />
      </ItemPart>
    </PartsTestIdProvider>
  );
};

SegmentedControlItem.displayName = 'SegmentedControlItem';
