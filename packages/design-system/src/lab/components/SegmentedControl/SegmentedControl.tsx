import {
  type ComponentPropsWithRef,
  cloneElement,
  type FC,
  isValidElement,
  type ReactNode,
} from 'react';
import type { ChangeDetails, RadioGroupReason } from '@wallarm-org/behaviors';
import { RadioGroupIndicator, RadioGroupRoot } from '@wallarm-org/behaviors/react';
import {
  segmentedControlIndicatorClassNames,
  segmentedControlVariants,
} from '../../../components/SegmentedControl/classes';
import { cn } from '../../../utils/cn';
import { mergeRefs } from '../../../utils/mergeRefs';
import { type TestableProps, TestIdProvider } from '../../../utils/testId';
import { useToolbarMember } from '../Toolbar/useToolbarMember';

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

// Whether React can render `value`: an element's children, read from its untyped props.
const isNode = (value: unknown): value is ReactNode =>
  value == null ||
  typeof value === 'string' ||
  typeof value === 'number' ||
  typeof value === 'bigint' ||
  typeof value === 'boolean' ||
  isValidElement(value) ||
  (Array.isArray(value) && value.every(isNode));

// The sliding pill under the checked item (components/SegmentedControl's indicator): the radio
// group's indicator writes Ark's inline position, variables and move-only transition.
const pill = <RadioGroupIndicator className={segmentedControlIndicatorClassNames} />;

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
  ref,
  'data-testid': testId,
  ...props
}) => {
  // Inside a lab Toolbar its segments join the toolbar's one tab stop and arrows (UI SDK 2d80edd8).
  const member = useToolbarMember<HTMLDivElement>();
  // The pill goes first inside the group, also when the group is the asChild element.
  const content = (inner: ReactNode) => (
    <>
      {pill}
      <TestIdProvider value={testId}>{inner}</TestIdProvider>
    </>
  );
  // Every element's props may hold children of any type; render them only if React can.
  const child = isValidElement<{ children?: unknown }>(children) ? children : undefined;
  const inner = child?.props.children;

  return (
    <RadioGroupRoot
      key={member.key}
      {...props}
      ref={mergeRefs(ref, member.ref)}
      scope={member.scope}
      itemTabStops
      asChild={asChild}
      data-testid={testId}
      // `relative`: Ark's inline `position: relative` on the root, which positions the pill.
      className={cn(segmentedControlVariants({ fullWidth }), 'relative', className)}
    >
      {asChild && child
        ? cloneElement(child, undefined, content(isNode(inner) ? inner : null))
        : content(children)}
    </RadioGroupRoot>
  );
};

SegmentedControl.displayName = 'SegmentedControl';
