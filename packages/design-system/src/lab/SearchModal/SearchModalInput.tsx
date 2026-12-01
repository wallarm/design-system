import { type ComponentPropsWithRef, type MouseEvent, type ReactElement, useRef } from 'react';
import { useMergedRef } from '@wallarm-org/behaviors/react';
import { Kbd } from '../../components/Kbd';
import { Loader } from '../../components/Loader';
import { searchModalInputVariants } from '../../components/SearchModal/classes';
import { Search, X } from '../../icons';
import { cn } from '../../utils/cn';
import { type TestableProps, useTestId } from '../../utils/testId';
import { commandParts, dialogParts } from './parts';

export interface SearchModalInputProps
  extends Omit<ComponentPropsWithRef<'input'>, 'value' | 'defaultValue'>,
    TestableProps {
  /** Show a loading spinner replacing the search icon. */
  loading?: boolean;
}

/**
 * The search field (the kernel combobox) in the DS wrapper (test id `--input`), with the internal
 * Clear and Close (ESC) buttons. `ref`, `className`, a consumer `data-testid`, `onChange` and the
 * other props land on the `<input>`.
 */
export function SearchModalInput({
  ref,
  loading = false,
  className,
  ...props
}: SearchModalInputProps): ReactElement {
  const testId = useTestId('input');
  const query = commandParts.useRoot(state => state.query) ?? '';
  const command = commandParts.useRoot((_state, api) => api);
  const dialog = dialogParts.useRoot((_state, api) => api);
  const field = useRef<HTMLInputElement>(null);
  const inputRef = useMergedRef(ref, field);

  const handleClear = (event: MouseEvent<HTMLButtonElement>) => {
    command?.setQuery('', 'clear-press', event.nativeEvent);
    field.current?.focus();
  };
  const handleClose = (event: MouseEvent<HTMLButtonElement>) => {
    dialog?.setOpen(false, 'close-press', event.nativeEvent);
  };

  return (
    <div data-slot='search-modal-input' data-testid={testId} className={searchModalInputVariants()}>
      {loading ? (
        <span className='shrink-0'>
          <Loader size='sm' />
        </span>
      ) : (
        <Search className='text-text-secondary shrink-0 !icon-md' />
      )}
      <commandParts.Input
        {...props}
        ref={inputRef}
        className={cn(
          'flex-1 h-48 bg-transparent text-text-primary text-base',
          'placeholder:text-text-hint outline-none',
          className,
        )}
        autoComplete='off'
      />
      {query && (
        <button
          type='button'
          tabIndex={-1}
          onClick={handleClear}
          className='shrink-0 cursor-pointer text-text-secondary hover:text-text-primary transition-colors'
          aria-label='Clear search'
        >
          <X className='!icon-md' />
        </button>
      )}
      <button
        type='button'
        tabIndex={-1}
        onClick={handleClose}
        className='flex shrink-0 cursor-pointer'
        aria-label='Close'
      >
        <Kbd size='small'>ESC</Kbd>
      </button>
    </div>
  );
}

SearchModalInput.displayName = 'SearchModalInput';
