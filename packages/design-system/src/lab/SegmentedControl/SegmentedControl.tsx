import {
  type ComponentPropsWithRef,
  cloneElement,
  type FC,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from 'react';
import type { ChangeDetails, RadioGroupReason } from '@wallarm-org/behaviors';
import { RadioGroupRoot } from '@wallarm-org/behaviors/react';
import {
  segmentedControlIndicatorClassNames,
  segmentedControlVariants,
} from '../../components/SegmentedControl/classes';
import { cn } from '../../utils/cn';
import { type TestableProps, TestIdProvider } from '../../utils/testId';
import { TabsIndicator } from '../Tabs/TabsIndicator';

export type SegmentedControlValueChangeReason = RadioGroupReason;
export type SegmentedControlValueChangeDetails = ChangeDetails<SegmentedControlValueChangeReason>;

export interface SegmentedControlProps
  extends Omit<ComponentPropsWithRef<'div'>, 'defaultValue' | 'onChange'>,
    TestableProps {
  /** The checked item; `null` checks none. */
  value?: string | null;
  defaultValue?: string | null;
  /** Called before the change; `details.cancel()` keeps the current value. */
  onValueChange?: (value: string | null, details: SegmentedControlValueChangeDetails) => void;
  /** Every radio's input name (the form value). */
  name?: string;
  /** Disables every item. */
  disabled?: boolean;
  /** Stretch to the container and split the width evenly between the items. */
  fullWidth?: boolean;
  asChild?: boolean;
}

// The sliding pill, measured under the checked item (components/SegmentedControl's indicator).
const pill = (
  <TabsIndicator
    className={segmentedControlIndicatorClassNames}
    selected='[data-slot="radio-group-item"][data-state="checked"]'
    slot='segmented-control-indicator'
  />
);

/**
 * A row of segments over one `string | null` value: a `role="radiogroup"` of native radios. As in
 * Ark's SegmentGroup every segment is a tab stop; Space or Enter checks it and focuses its radio,
 * where arrows check. Owns no panel: re-render the content from `value`.
 */
export const SegmentedControl: FC<SegmentedControlProps> = ({
  fullWidth = false,
  className,
  asChild,
  children,
  'data-testid': testId,
  ...props
}) => {
  // The pill goes first inside the group, also when the group is the asChild element.
  const content = (inner: ReactNode) => (
    <>
      {pill}
      <TestIdProvider value={testId}>{inner}</TestIdProvider>
    </>
  );
  const child = children as ReactElement<{ children?: ReactNode }>;

  return (
    <RadioGroupRoot
      {...props}
      itemTabStops
      asChild={asChild}
      data-testid={testId}
      className={cn(segmentedControlVariants({ fullWidth }), className)}
    >
      {asChild && isValidElement(child)
        ? cloneElement(child, undefined, content(child.props.children))
        : content(children)}
    </RadioGroupRoot>
  );
};

SegmentedControl.displayName = 'SegmentedControl';
