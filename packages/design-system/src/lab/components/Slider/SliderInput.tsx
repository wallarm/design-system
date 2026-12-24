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

import { sliderInputBoxClassNames } from '../../../components/Slider/classes';
import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';
import { definedProps, FieldControlScope, useFieldControl } from '../Field/FieldContext';
import { Input } from '../Input';
import { useSliderContext } from './SliderContext';

export interface SliderInputProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'value' | 'defaultValue' | 'size'
> {
  /** Which thumb the box is bound to (0 = single/low, 1 = high). */
  index?: number;
  /** The `<input>`. */
  ref?: Ref<HTMLInputElement>;
}

/**
 * A numbers-only lab `Input`, two-way bound to the thumb at `index`. While focused it shows what
 * was typed; blur or Enter commits it (clamped and snapped by the slider), as the DS SliderInput.
 * In a lab Field it takes the Field's attrs but keeps its own `useId` id (R64), so two range boxes
 * never share the Field's id; the Slider root stays the control part.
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
  // The Field's control attrs without its id, as Ark's field input under the DS `id={useId()}`.
  const { id: _fieldId, ...field } = useFieldControl()?.attrs ?? {};
  // The slider's own readOnly (own ?? field) over the Field's mark, as the box's readonly.
  const fieldAttrs =
    'data-readonly' in field ? { ...field, 'data-readonly': readOnly ? '' : undefined } : field;
  const [draft, setDraft] = useState<string | null>(null);

  const commit = (event: Event) => {
    if (draft === null) return;
    const next = Number(draft);
    // An empty or non-numeric draft (a lone '-' or '.') moves nothing; the box re-syncs.
    if (draft !== '' && !Number.isNaN(next)) api?.setThumbValue(index, next, 'input-commit', event);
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
    <FieldControlScope value={null}>
      <Input
        {...fieldAttrs}
        {...definedProps(rest)}
        ref={ref}
        inputMode='numeric'
        id={idProp ?? autoId}
        value={draft ?? sliderText}
        disabled={disabled}
        readOnly={readOnly}
        invalid={invalid}
        aria-label={
          ariaLabel ?? (isRange ? (index === 0 ? 'Minimum value' : 'Maximum value') : 'Value')
        }
        data-testid={testId}
        className={cn(sliderInputBoxClassNames, className)}
        onChange={handleChange}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
      />
    </FieldControlScope>
  );
};

SliderInput.displayName = 'SliderInput';
