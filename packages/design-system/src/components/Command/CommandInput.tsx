import type { FC, InputHTMLAttributes, Ref } from 'react';

import { Search, X } from '../../icons';
import { cn } from '../../utils/cn';
import { mergeRefs } from '../../utils/mergeRefs';
import { useTestId } from '../../utils/testId';
import { Kbd } from '../Kbd';
import { Loader } from '../Loader';
import { commandInputVariants } from './classes';
import { useCommandContext } from './CommandContext';

export interface CommandInputProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'value' | 'onChange'
> {
  ref?: Ref<HTMLInputElement>;
  /** Show a loading spinner replacing the search icon */
  loading?: boolean;
}

export const CommandInput: FC<CommandInputProps> = ({
  ref,
  loading = false,
  className,
  ...props
}) => {
  const testId = useTestId('input');
  const { query, setQuery, inputRef, close } = useCommandContext();

  return (
    <div data-slot='command-input' data-testid={testId} className={commandInputVariants()}>
      {loading ? (
        <span className='shrink-0'>
          <Loader size='sm' />
        </span>
      ) : (
        <Search className='!icon-md shrink-0 text-text-secondary' />
      )}
      <input
        {...props}
        ref={mergeRefs(inputRef, ref)}
        value={query}
        onChange={e => setQuery(e.target.value)}
        className={cn(
          'h-48 flex-1 bg-transparent text-base text-text-primary',
          'outline-none placeholder:text-text-hint',
          className,
        )}
        autoComplete='off'
      />
      {query && (
        <button
          type='button'
          tabIndex={-1}
          onClick={() => {
            setQuery('');
            inputRef.current?.focus();
          }}
          className='shrink-0 cursor-pointer rounded-4 text-text-secondary transition-colors duration-hover hover:bg-states-primary-hover hover:text-text-primary active:bg-states-primary-pressed active:duration-press'
          aria-label='Clear search'
        >
          <X className='!icon-md' />
        </button>
      )}
      <button
        type='button'
        tabIndex={-1}
        onClick={close}
        className='flex shrink-0 cursor-pointer rounded-4 [&>kbd]:transition-colors [&>kbd]:duration-hover hover:[&>kbd]:bg-states-primary-hover active:[&>kbd]:bg-states-primary-pressed active:[&>kbd]:duration-press'
        aria-label='Close'
      >
        <Kbd size='small'>ESC</Kbd>
      </button>
    </div>
  );
};

CommandInput.displayName = 'CommandInput';
