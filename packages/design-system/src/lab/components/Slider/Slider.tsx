import { type FC, type ReactNode, type Ref, useState } from 'react';
import {
  type ChangeDetails,
  type ChangeSource,
  normalizeSliderValues,
  type SliderCommitDetails,
  type SliderReason,
} from '@wallarm-org/behaviors';
import { SliderRoot, useMergedRef } from '@wallarm-org/behaviors/react';
import { sliderVariants } from '../../../components/Slider/classes';
import type { SliderMark } from '../../../components/Slider/types';
import { cn } from '../../../utils/cn';
import { type TestableProps, TestIdProvider } from '../../../utils/testId';
import { useField, useFieldControl } from '../Field/FieldContext';
import { SliderContextProvider } from './SliderContext';

/**
 * What a user action sends; the kernel's `imperative` (its api `setValue`) is not exposed. A form
 * reset also calls `onValueChange`, with `reset`, as DS.
 */
export type SliderValueChangeReason = Exclude<SliderReason, 'imperative' | 'reset'>;
export type SliderValueChangeDetails = ChangeDetails<SliderValueChangeReason>;
export type SliderValueCommitReason = SliderValueChangeReason;

/** What `onValueCommit` gets besides the value: no `cancel()`, the value is already set. */
export interface SliderValueCommitDetails {
  reason: SliderValueCommitReason;
  event?: Event;
  /** How the user caused it, like `keyboard`; `programmatic` for a script, `agent` for an agent. */
  source: ChangeSource;
  /** The index of the thumb that moved. */
  thumb: number;
}

type KernelValueChange = (value: number[], details: ChangeDetails<SliderReason>) => void;
type KernelValueCommit = (value: number[], details: SliderCommitDetails) => void;

export interface SliderProps extends TestableProps {
  /** One entry per thumb: `[n]` single, `[low, high]` range. */
  value?: number[];
  /** Default `[50]`. */
  defaultValue?: number[];
  /** Live, on every value a press, drag, key or input asks for; `details.cancel()` keeps the value. */
  onValueChange?: (value: number[], details: SliderValueChangeDetails) => void;
  /** On release, and after every handled key, even one that changed nothing (as Ark). */
  onValueCommit?: (value: number[], details: SliderValueCommitDetails) => void;
  /** Default 0. */
  min?: number;
  /** Default 100. */
  max?: number;
  /** Default 1. */
  step?: number;
  /** How many steps apart the thumbs stay. Default 0; they never cross. */
  minStepsBetweenThumbs?: number;
  /** Default: the enclosing lab Field's. */
  disabled?: boolean;
  /** Focusable, but nothing changes the value. Default: the Field's. */
  readOnly?: boolean;
  /** Repaints the thumb. Or'ed with the Field's `invalid`, as the DS's `error`. */
  invalid?: boolean;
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
 * `SliderInput` / `SliderValue`. In a lab `Field`, as the DS in its Field: `FieldLabel` names a
 * single thumb, `FieldDescription` describes it, and `invalid` / `disabled` / `readOnly` apply.
 */
export const Slider: FC<SliderProps> = ({
  value,
  defaultValue = [50],
  onValueChange,
  onValueCommit,
  min,
  max,
  step,
  minStepsBetweenThumbs,
  disabled,
  readOnly,
  invalid: ownInvalid = false,
  getAriaValueText,
  name,
  form,
  className,
  children,
  ref,
  'data-testid': testId,
}) => {
  // components/Slider/Slider.tsx:86-89: `error || field.invalid` (`error` is our `invalid`),
  // the rest `own ?? field` (R56).
  const field = useField();
  const control = useFieldControl();
  const invalid = ownInvalid || Boolean(field?.invalid);
  const isDisabled = disabled ?? field?.disabled ?? false;
  const isReadOnly = readOnly ?? field?.readOnly ?? false;
  const thumbCount = (value ?? defaultValue).length;
  const isRange = thumbCount > 1;
  // The root is the Field's control part, so the Field writes nothing onto a thumb; it takes the
  // control id, so `FieldLabel`'s `for` names an element (Ark's names none).
  const rootRef = useMergedRef<HTMLDivElement>(control?.ref, ref);

  // Published by SliderMarks in a layout effect, so the value text is right before paint.
  const [marks, setMarks] = useState<SliderMark[]>([]);
  const registerMarks = (next: SliderMark[]) =>
    setMarks(prev => (sameMarks(prev, next) ? prev : next));
  const markText = (v: number) => marks.find(mark => mark.value === v)?.label ?? String(v);
  // Ark snaps a controlled and a default value to `step` between its neighbours (zag
  // `normalize`), so a float zoom like `1 + 0.1 + 0.1` reads 1.2 (S1).
  const range = {
    min: min ?? 0,
    max: max ?? 100,
    step: step ?? 1,
    minStepsBetweenThumbs: minStepsBetweenThumbs ?? 0,
  };

  return (
    <SliderRoot
      ref={rootRef}
      id={control?.attrs.id as string | undefined}
      value={value && normalizeSliderValues(value, range)}
      defaultValue={normalizeSliderValues(defaultValue, range)}
      onValueChange={onValueChange as KernelValueChange | undefined}
      onValueCommit={onValueCommit as KernelValueCommit | undefined}
      min={min}
      max={max}
      step={step}
      minStepsBetweenThumbs={minStepsBetweenThumbs}
      // Ark leaves Escape alone mid-drag: the drag goes on and a dialog around closes (DS behavior).
      cancelDragOnEscape={false}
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
          // A single thumb is named by a mounted FieldLabel (DS `fieldLabelId`, mounted only).
          fieldLabelId: isRange ? undefined : field?.ariaLabelledby,
          ariaDescribedby: field?.ariaDescribedby,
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
