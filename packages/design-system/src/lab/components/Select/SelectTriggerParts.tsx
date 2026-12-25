// The trigger's inner parts, as components/Select draws them: Ark's Control, Indicator (SelectArrow),
// ValueText and SelectValueIcon. Not exported from the lab index, as in the DS.
import type { FC, HTMLAttributes } from 'react';

import {
  SelectControl as ControlPart,
  useSelectState,
  SelectValueText as ValueTextPart,
} from '@wallarm-org/behaviors/react';

import { ChevronDown } from '../../../icons';
import { cn } from '../../../utils/cn';
import { useSelectContext, useSelectedItems } from './SelectContext';

const present = (flag: boolean) => (flag ? '' : undefined);
const stateAttrs = (state: {
  open: boolean;
  disabled: boolean;
  fieldsetDisabled: boolean;
  invalid: boolean;
}) => ({
  'data-state': state.open ? 'open' : 'closed',
  'data-disabled': present(state.disabled || state.fieldsetDisabled),
  'data-invalid': present(state.invalid),
});

// Ark's state attributes on the indicator.
const useStateAttrs = () => useSelectState(stateAttrs);

/** Ark's `Select.Control`: the box around the trigger. */
export const SelectControl: FC<Pick<HTMLAttributes<HTMLDivElement>, 'children' | 'className'>> = ({
  children,
  className,
}) => <ControlPart className={className}>{children}</ControlPart>;

SelectControl.displayName = 'SelectControl';

/** The chevron; turns over while the list is open. */
export const SelectArrow: FC<{ className?: string }> = ({ className }) => (
  <ChevronDown
    {...useStateAttrs()}
    data-slot='select-indicator'
    className={cn(
      'ml-auto icon-md transition-transform duration-fast ease-out-strong data-[state=open]:rotate-180 motion-reduce:transition-none',
      className,
    )}
  />
);

SelectArrow.displayName = 'SelectArrow';

export interface SelectValueTextProps {
  /** Shown while nothing is selected. */
  placeholder?: string;
}

const customOf = (state: { custom: unknown }) => state.custom;

/**
 * The selected labels joined with commas (Ark's `valueAsString`), else the placeholder. A content
 * level's custom value shows as the Select's `formatCustom` text, else its node's label (R77).
 */
export const SelectValueText: FC<SelectValueTextProps> = ({ placeholder }) => {
  const labels = useSelectedItems().map(item => item.label);
  const { formatCustom } = useSelectContext();
  const custom = useSelectState(customOf);
  return (
    <ValueTextPart className={cn('truncate')}>
      {custom !== undefined && formatCustom
        ? formatCustom(custom)
        : labels.length
          ? labels.join(', ')
          : placeholder}
    </ValueTextPart>
  );
};

SelectValueText.displayName = 'SelectValueText';

/** The selected item's leading element or icon (`index` of several). */
export const SelectValueIcon: FC<{ index?: number }> = ({ index = 0 }) => {
  const item = useSelectedItems()[index];
  if (item?.leading) return item.leading;
  const Icon = item?.icon;
  return Icon ? <Icon /> : null;
};

SelectValueIcon.displayName = 'SelectValueIcon';
