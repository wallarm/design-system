import { type ButtonHTMLAttributes, type FC, type MouseEvent, type Ref, useContext } from 'react';
import { flushSync } from 'react-dom';
import type { SelectApi } from '@wallarm-org/behaviors';
import { useSelectState } from '@wallarm-org/behaviors/react';
import { filterDropdownClearClassName } from '../../../components/FilterDropdown/classes';
import { X } from '../../../icons';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { SelectFilterContext } from './SelectContext';

export interface SelectFilterClearProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    TestableProps {
  ref?: Ref<HTMLButtonElement>;
  /** Default `select-filter-clear`. */
  'data-slot'?: string;
}

const apiOf = (_state: unknown, api: SelectApi) => api;
const isOff = (state: { disabled: boolean; fieldsetDisabled: boolean }) =>
  state.disabled || state.fieldsetDisabled;

/**
 * @internal Clears (`clear-press`), then focuses the trigger as it is after the clear: a cleared
 * path pill loses its tooltip and the trigger remounts.
 */
export const clearToTrigger = (
  api: SelectApi | undefined,
  trigger: { current: HTMLButtonElement | null },
  event: Event,
) => {
  flushSync(() => api?.clear(event));
  trigger.current?.focus();
};

/**
 * The ✕ of a `SelectFilterButton`, which renders one on its own; pass one as its child to replace
 * it (for example to add attributes). Renders only while a path or a multiple value is picked,
 * and hands focus back to the trigger before it disappears.
 */
export const SelectFilterClear: FC<SelectFilterClearProps> = ({
  ref,
  className,
  children,
  disabled,
  onClick,
  'aria-label': ariaLabel,
  'data-slot': slot = 'select-filter-clear',
  'data-testid': testIdProp,
  ...props
}) => {
  const filter = useContext(SelectFilterContext);
  const api = useSelectState(apiOf);
  const off = useSelectState(isOff) ?? false;
  const testId = useTestId('clear', testIdProp);
  if (!filter) throw new Error('SelectFilterClear must be rendered inside <SelectFilterButton>');
  if (!filter.clearable) return null;

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (event.defaultPrevented) return;
    clearToTrigger(api, filter.triggerRef, event.nativeEvent);
  };

  return (
    <button
      type='button'
      {...props}
      ref={ref}
      data-slot={slot}
      data-testid={testId}
      aria-label={ariaLabel ?? `Clear ${filter.label}`}
      // A disabled Select always wins; the ✕ can still be disabled on its own.
      disabled={off || disabled}
      onClick={handleClick}
      className={cn(filterDropdownClearClassName, className)}
    >
      {children ?? <X size='md' />}
    </button>
  );
};

SelectFilterClear.displayName = 'SelectFilterClear';
