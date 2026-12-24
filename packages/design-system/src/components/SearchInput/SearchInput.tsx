import { type ChangeEvent, type FC, type InputHTMLAttributes, type Ref, useState } from 'react';

import { Search, X } from '../../icons';
import { cn } from '../../utils/cn';
import type { TestableProps } from '../../utils/testId';
import { Input } from '../Input';
import { InputGroup } from '../InputGroup/InputGroup';
import { InputGroupAddon } from '../InputGroup/InputGroupAddon';

type SearchInputSize = 'default' | 'medium' | 'small';

export interface SearchInputProps
  extends
    Omit<
      InputHTMLAttributes<HTMLInputElement>,
      'size' | 'type' | 'value' | 'defaultValue' | 'onChange'
    >,
    TestableProps {
  /** Current search value (controlled). Omit it to let the input keep its own value. */
  value?: string;
  /** Initial value when `value` is omitted (uncontrolled). @default '' */
  defaultValue?: string;
  /** Called when the value changes (typing or clearing). */
  onChange?: (value: string) => void;
  /** Called when the clear button is clicked. Fires before onChange(''). */
  onClear?: () => void;
  /** Input size variant. @default 'default' */
  size?: SearchInputSize;
  /** @default false */
  disabled?: boolean;
  ref?: Ref<HTMLInputElement>;
}

export const SearchInput: FC<SearchInputProps> = ({
  value: controlledValue,
  defaultValue = '',
  onChange,
  onClear,
  size = 'default',
  disabled = false,
  placeholder = 'Search',
  className,
  ref,
  'data-testid': testId,
  ...rest
}) => {
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const value = controlledValue ?? uncontrolledValue;

  const setValue = (next: string) => {
    if (controlledValue === undefined) setUncontrolledValue(next);
    onChange?.(next);
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    setValue(event.target.value);
  };

  const handleClear = () => {
    onClear?.();
    setValue('');
  };

  const showClear = value.length > 0 && !disabled;

  return (
    <InputGroup size={size} className={className} data-slot='search-input' data-testid={testId}>
      <InputGroupAddon>
        <Search />
      </InputGroupAddon>
      <Input
        {...rest}
        type='text'
        value={value}
        onChange={handleChange}
        placeholder={placeholder}
        disabled={disabled}
        size={size}
        ref={ref}
      />
      <InputGroupAddon align='inline-end'>
        <button
          type='button'
          tabIndex={-1}
          disabled={!showClear}
          onClick={handleClear}
          aria-label='Clear'
          aria-hidden={!showClear}
          className={cn(
            'flex text-icon-secondary transition-[color,opacity] hover:not-disabled:text-icon-primary',
            showClear ? 'cursor-pointer opacity-100' : 'pointer-events-none opacity-0',
          )}
        >
          <X size='md' />
        </button>
      </InputGroupAddon>
    </InputGroup>
  );
};

SearchInput.displayName = 'SearchInput';
