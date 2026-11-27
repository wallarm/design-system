import type { ChangeEvent, FC, InputHTMLAttributes, KeyboardEvent, Ref } from 'react';
import { inputVariants } from '../../components/Input/classes';
import { InputGroup } from '../../components/InputGroup/InputGroup';
import { InputGroupAddon } from '../../components/InputGroup/InputGroupAddon';
import { Search, X } from '../../icons';
import { cn } from '../../utils/cn';
import { type TestableProps, useTestId } from '../../utils/testId';
import { useSelectContext } from './SelectContext';

export interface SelectSearchInputProps
  extends Omit<
      InputHTMLAttributes<HTMLInputElement>,
      'children' | 'onChange' | 'color' | 'size' | 'type' | 'value' | 'defaultValue'
    >,
    TestableProps {
  value: string;
  onChange: (value: string) => void;
  /** Called when the built-in clear button empties the field, before `onChange('')`. */
  onClear?: () => void;
  ref?: Ref<HTMLInputElement>;
}

// components/Select/SelectSearchInput: keys the field keeps, stopped at keydown. The kernel leaves
// them to a field anyway; stopping them keeps an outer handler from seeing them, as the DS.
const INPUT_OWNED_KEYS = new Set([' ', 'Home', 'End']);

/**
 * The search field, drawn as the DS `SearchInput` with a plain `<input>` (the DS `Input` reads
 * Ark's Field). `ref`, analytics and other input props land on the `<input>`; `data-testid` on the
 * group. Renders nothing while the collection is below its `searchThreshold` (R49).
 */
export const SelectSearchInput: FC<SelectSearchInputProps> = ({
  value,
  onChange,
  onClear,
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
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value);
  const handleClear = () => {
    onClear?.();
    onChange('');
  };

  const showClear = value.length > 0 && !disabled;

  if (search?.searchable === false) return null;

  return (
    <InputGroup className={className} data-slot='search-input' data-testid={testId}>
      <InputGroupAddon>
        <Search />
      </InputGroupAddon>
      <input
        {...rest}
        type='text'
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className={cn(inputVariants({ error: false, size: 'default' }))}
        disabled={disabled}
        aria-invalid={false}
        aria-disabled={disabled}
        ref={ref}
        data-slot='input'
      />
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
