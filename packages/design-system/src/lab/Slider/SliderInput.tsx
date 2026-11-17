import type {
  ChangeEventHandler,
  FC,
  FocusEventHandler,
  InputHTMLAttributes,
  KeyboardEventHandler,
  Ref,
} from 'react';
import { useId, useState } from 'react';
import { useSliderState } from '@wallarm-org/behaviors/react';
import { inputVariants } from '../../components/Input/classes';
import { sliderInputBoxClassNames } from '../../components/Slider/classes';
import { cn } from '../../utils/cn';
import { useTestId } from '../../utils/testId';
import { useSliderContext } from './SliderContext';

export interface SliderInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'defaultValue' | 'size'> {
  /** Which thumb the box is bound to (0 = single/low, 1 = high). */
  index?: number;
  /** The `<input>`. */
  ref?: Ref<HTMLInputElement>;
}

/**
 * A numbers-only `<input>` drawn like the DS `Input` (no Ark Field), two-way bound to the thumb at `index`. While focused it shows what was
 * typed; blur or Enter commits it (clamped and snapped by the slider), as the DS SliderInput.
 */
export const SliderInput: FC<SliderInputProps> = ({
  index = 0,
  'aria-label': ariaLabel,
  id: idProp,
  className,
  ref,
  onChange: onChangeProp,
  onBlur: onBlurProp,
  onKeyDown: onKeyDownProp,
  ...rest
}) => {
  const { isRange, disabled, invalid, readOnly } = useSliderContext();
  const sliderText = String(useSliderState(state => state.value[index]) ?? '');
  const api = useSliderState((_state, sliderApi) => sliderApi);
  const autoId = useId();
  const testId = useTestId(isRange ? `input-${index}` : 'input');
  const [draft, setDraft] = useState<string | null>(null);

  const commit = (event: Event) => {
    if (draft === null) return;
    const next = Number(draft);
    // An empty or non-numeric draft (a lone '-' or '.') moves nothing; the box re-syncs.
    if (draft !== '' && !Number.isNaN(next)) api?.setThumbValue(index, next, event);
    setDraft(null);
  };

  const handleChange: ChangeEventHandler<HTMLInputElement> = event => {
    onChangeProp?.(event);
    if (readOnly) return;
    setDraft(event.target.value);
  };
  const handleBlur: FocusEventHandler<HTMLInputElement> = event => {
    onBlurProp?.(event);
    commit(event.nativeEvent);
  };
  const handleKeyDown: KeyboardEventHandler<HTMLInputElement> = event => {
    onKeyDownProp?.(event);
    if (event.key === 'Enter') commit(event.nativeEvent);
  };

  return (
    <input
      {...rest}
      ref={ref}
      inputMode='numeric'
      id={idProp ?? autoId}
      value={draft ?? sliderText}
      disabled={disabled}
      readOnly={readOnly}
      aria-invalid={invalid}
      aria-disabled={disabled}
      data-slot='input'
      aria-label={
        ariaLabel ?? (isRange ? (index === 0 ? 'Minimum value' : 'Maximum value') : 'Value')
      }
      data-testid={testId}
      className={cn(inputVariants({ error: invalid }), sliderInputBoxClassNames, className)}
      onChange={handleChange}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
    />
  );
};

SliderInput.displayName = 'SliderInput';
