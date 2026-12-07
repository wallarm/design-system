import { type ComponentProps, use } from 'react';
import { PopoverTrigger } from '@wallarm-org/behaviors/react';
import { cn } from '../../../recipes';
import {
  emptySwatchClasses,
  swatchFill,
  triggerClasses,
  triggerSwatchClasses,
  valueTextClasses,
} from './classes';
import { SwatchPickerParts } from './parts';
import { TriggerPropsContext } from './SwatchPicker';
import { colorNames } from './swatchPickerPrimitive';

export type SwatchPickerTriggerProps = ComponentProps<typeof PopoverTrigger> & {
  /** Shown when no color is chosen. */
  placeholder?: string;
};

/** The button that opens the grid, named by the picker's label and the chosen color in words. */
export function SwatchPickerTrigger({
  className,
  placeholder = 'None',
  ...props
}: SwatchPickerTriggerProps) {
  const fromRoot = use(TriggerPropsContext);
  const root = SwatchPickerParts.useRoot((state, _api, id) => ({
    value: state.value,
    label: id('label'),
    valueText: id('value-text'),
  }));
  const value = root?.value ?? null;
  return (
    // The picker is what agents drive. Hiding the popover's trigger hides what's inside it from
    // them too, so the swatch and the text inside are plain spans, not parts of the picker.
    <PopoverTrigger
      data-agent-hidden=''
      aria-labelledby={root ? `${root.label} ${root.valueText}` : undefined}
      {...fromRoot}
      {...props}
      className={cn(triggerClasses, fromRoot.className, className)}
    >
      <span
        aria-hidden
        className={cn(value ? swatchFill[value] : emptySwatchClasses, triggerSwatchClasses)}
      />
      <span id={root?.valueText} className={valueTextClasses}>
        {value ? colorNames[value] : placeholder}
      </span>
    </PopoverTrigger>
  );
}
