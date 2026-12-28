import type { ComponentPropsWithRef, FC } from 'react';

import { ListboxItemIndicator, useListboxState } from '@wallarm-org/behaviors/react';

import { Checkmark } from '../../../components/Checkmark';
import { Check } from '../../../icons';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { useListboxItemContext } from './ListboxContext';

export interface ListboxIndicatorProps extends ComponentPropsWithRef<'div'>, TestableProps {
  asChild?: boolean;
}

/**
 * The option's selected mark at its right end (SelectOptionIndicator): a check when single, always
 * mounted and faded and scaled in when selected; a `Checkmark` box when multiple, always shown.
 */
export const ListboxIndicator: FC<ListboxIndicatorProps> = ({
  className,
  children,
  'data-testid': ownTestId,
  ...props
}) => {
  const { value, disabled } = useListboxItemContext();
  const testId = useTestId('option-indicator', ownTestId);
  const multiple = useListboxState(state => state.multiple) ?? false;
  const selected = useListboxState(state => [state.value].flat().includes(value)) ?? false;

  return (
    // The wrapper places the mark; the test id stays on it, as SelectOptionIndicator's.
    <div data-testid={testId} className='absolute top-6 right-8 flex h-20 items-center justify-end'>
      <ListboxItemIndicator
        {...props}
        value={value}
        disabled={disabled}
        // Mounted while unselected too, so the single check fades and scales out (DS hidden={false}).
        hidden={false}
        className={cn(
          'pointer-events-none flex items-center',
          !multiple &&
            'transition-[opacity,scale] duration-indicator ease-panel data-[state=unchecked]:scale-75 data-[state=unchecked]:opacity-0 motion-reduce:data-[state=unchecked]:scale-100',
          className,
        )}
      >
        {children ??
          (multiple ? <Checkmark checkedState={selected} /> : <Check className='icon-md' />)}
      </ListboxItemIndicator>
    </div>
  );
};

ListboxIndicator.displayName = 'ListboxIndicator';
