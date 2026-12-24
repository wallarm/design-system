import type { ChangeEvent, FC, InputHTMLAttributes, KeyboardEvent, MouseEvent, Ref } from 'react';

import {
  type ChangeDetails,
  changeDetails,
  type InputValueChangeReason,
} from '@wallarm-org/behaviors';

import { InputGroup } from '../../../components/InputGroup/InputGroup';
import { InputGroupAddon } from '../../../components/InputGroup/InputGroupAddon';
import { Search, X } from '../../../icons';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { FieldControlScope } from '../Field/FieldContext';
import { Input } from '../Input';
import { useSelectContext } from './SelectContext';

/** Typing in the field, or the built-in clear button emptying it: the text field's reasons it reports. */
export type SelectSearchInputValueChangeReason = Extract<
  InputValueChangeReason,
  'input-change' | 'clear-press'
>;
export type SelectSearchInputValueChangeDetails = ChangeDetails<SelectSearchInputValueChangeReason>;

export interface SelectSearchInputProps
  extends
    Omit<
      InputHTMLAttributes<HTMLInputElement>,
      'children' | 'onChange' | 'color' | 'size' | 'type' | 'value' | 'defaultValue'
    >,
    TestableProps {
  value: string;
  /** The clear button reports `''` with `details.reason === 'clear-press'`. */
  onValueChange?: (value: string, details: SelectSearchInputValueChangeDetails) => void;
  ref?: Ref<HTMLInputElement>;
}

// components/Select/SelectSearchInput: keys the field keeps, stopped at keydown. The kernel leaves
// them to a field anyway; stopping them keeps an outer handler from seeing them, as the DS.
const INPUT_OWNED_KEYS = new Set([' ', 'Home', 'End']);

/**
 * The search field, drawn as the DS `SearchInput` on the lab `Input`, fenced from an enclosing
 * Field (R64): it never takes the Field's id, description, invalid or disabled (the DS one takes
 * the id, so it exists twice). `ref`, analytics and other input props land on the `<input>`;
 * `data-testid` on the group. Renders nothing while the collection is below its `searchThreshold`
 * (R49).
 */
export const SelectSearchInput: FC<SelectSearchInputProps> = ({
  value,
  onValueChange,
  onKeyDown,
  disabled = false,
  placeholder = 'Search',
  className,
  ref,
  'data-testid': testIdProp,
  ...rest
}) => {
  const testId = useTestId('search-input', testIdProp);
  const { search } = useSelectContext();

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event);
    if (INPUT_OWNED_KEYS.has(event.key)) event.stopPropagation();
  };
  const handleChange = (event: ChangeEvent<HTMLInputElement>) =>
    onValueChange?.(event.target.value, changeDetails('input-change', event.nativeEvent));
  const handleClear = (event: MouseEvent<HTMLButtonElement>) =>
    onValueChange?.('', changeDetails('clear-press', event.nativeEvent));

  const showClear = value.length > 0 && !disabled;

  if (search?.searchable === false) return null;

  return (
    <InputGroup className={className} data-slot='search-input' data-testid={testId}>
      <InputGroupAddon>
        <Search />
      </InputGroupAddon>
      <FieldControlScope value={null}>
        <Input
          {...rest}
          type='text'
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          invalid={false}
          disabled={disabled}
          ref={ref}
        />
      </FieldControlScope>
      <InputGroupAddon align='inline-end'>
        <button
          type='button'
          tabIndex={showClear ? -1 : undefined}
          disabled={!showClear}
          onClick={handleClear}
          aria-label='Clear'
          aria-hidden={!showClear}
          className={cn('flex text-icon-secondary', showClear ? 'cursor-pointer' : 'invisible')}
        >
          <X size='md' />
        </button>
      </InputGroupAddon>
    </InputGroup>
  );
};

SelectSearchInput.displayName = 'SelectSearchInput';
