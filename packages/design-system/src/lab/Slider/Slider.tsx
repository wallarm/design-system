import { type FC, type ReactNode, type Ref, useState } from 'react';
import type { ChangeDetails, SliderReason } from '@wallarm-org/behaviors';
import { SliderRoot } from '@wallarm-org/behaviors/react';
import { useFieldContext } from '../../components/Field/useFieldContext';
import { sliderVariants } from '../../components/Slider/classes';
import type { SliderMark } from '../../components/Slider/types';
import { cn } from '../../utils/cn';
import { type TestableProps, TestIdProvider } from '../../utils/testId';
import { SliderContextProvider } from './SliderContext';

export type SliderChangeDetails = ChangeDetails<SliderReason>;

/** What `onValueChangeEnd` gets besides the value: no `cancel()`, the value is already set. */
export interface SliderEndDetails {
  reason: SliderReason;
  event?: Event;
}

export interface SliderProps extends TestableProps {
  /** One entry per thumb: `[n]` single, `[low, high]` range. */
  value?: number[];
  /** Default `[50]`. */
  defaultValue?: number[];
  /** Live, on every value a press, drag, key or input asks for; `details.cancel()` keeps the value. */
  onValueChange?: (value: number[], details: SliderChangeDetails) => void;
  /** On release, and after every handled key, even one that changed nothing (as Ark). */
  onValueChangeEnd?: (value: number[], details: SliderEndDetails) => void;
  /** Default 0. */
  min?: number;
  /** Default 100. */
  max?: number;
  /** Default 1. */
  step?: number;
  /** How many steps apart the thumbs stay. Default 0; they never cross. */
  minStepsBetweenThumbs?: number;
  disabled?: boolean;
  /** Focusable, but nothing changes the value. */
  readOnly?: boolean;
  /** Error state: repaints the thumb (the message is the Field's job). */
  error?: boolean;
  /** The thumb's `aria-valuetext`. Default: the mark label at the value, else the number. */
  getAriaValueText?: (value: number, index: number) => string;
  /** Submitted with each thumb's value (`name[]` for a range). */
  name?: string;
  form?: string;
  className?: string;
  children?: ReactNode;
  /** The root element. */
  ref?: Ref<HTMLDivElement>;
}

const sameMarks = (a: SliderMark[], b: SliderMark[]) =>
  a.length === b.length &&
  a.every((mark, i) => mark.value === b[i]?.value && mark.label === b[i]?.label);

/**
 * Slider on the behaviors `slider` primitive, styled as `components/Slider`. Compose
 * `SliderControl` holding one `SliderThumb` per value entry (and `SliderMarks`), plus optional
 * `SliderInput` / `SliderValue`. Reads a wrapping `Field` like the DS Slider.
 */
export const Slider: FC<SliderProps> = ({
  value,
  defaultValue = [50],
  onValueChange,
  onValueChangeEnd,
  min,
  max,
  step,
  minStepsBetweenThumbs,
  disabled,
  readOnly,
  error = false,
  getAriaValueText,
  name,
  form,
  className,
  children,
  ref,
  'data-testid': testId,
}) => {
  const field = useFieldContext();
  const invalid = error || Boolean(field?.invalid);
  const isDisabled = disabled ?? field?.disabled ?? false;
  const isReadOnly = readOnly ?? field?.readOnly ?? false;
  const thumbCount = (value ?? defaultValue).length;
  const isRange = thumbCount > 1;

  // Published by SliderMarks in a layout effect, so the value text is right before paint.
  const [marks, setMarks] = useState<SliderMark[]>([]);
  const registerMarks = (next: SliderMark[]) =>
    setMarks(prev => (sameMarks(prev, next) ? prev : next));
  const markText = (v: number) => marks.find(mark => mark.value === v)?.label ?? String(v);

  return (
    <SliderRoot
      ref={ref}
      value={value}
      defaultValue={defaultValue}
      onValueChange={onValueChange}
      onValueChangeEnd={onValueChangeEnd}
      min={min}
      max={max}
      step={step}
      minStepsBetweenThumbs={minStepsBetweenThumbs}
      disabled={isDisabled}
      readOnly={isReadOnly}
      invalid={invalid}
      getAriaValueText={getAriaValueText ?? markText}
      data-testid={testId}
      className={cn(sliderVariants(), className)}
    >
      <SliderContextProvider
        value={{
          isRange,
          thumbCount,
          invalid,
          disabled: isDisabled,
          readOnly: isReadOnly,
          ariaDescribedby: field?.ariaDescribedby,
          fieldLabelId: field && !isRange ? field.ids.label : undefined,
          name,
          form,
          marks,
          registerMarks,
        }}
      >
        <TestIdProvider value={testId}>{children}</TestIdProvider>
      </SliderContextProvider>
    </SliderRoot>
  );
};

Slider.displayName = 'Slider';
