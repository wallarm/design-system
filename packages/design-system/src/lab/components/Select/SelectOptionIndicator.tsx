import { type FC, useContext } from 'react';

import { useSelectState } from '@wallarm-org/behaviors/react';

import { Checkmark } from '../../../components/Checkmark';
import { Check } from '../../../icons';
import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';
import { SelectOptionContext } from './SelectContext';

/** It takes no props. */
export type SelectOptionIndicatorProps = Record<string, never>;

const isMultiple = (state: { multiple: boolean }) => state.multiple;

/**
 * A check while its option is selected, kept mounted so it fades and scales out; with `multiple`,
 * a checkbox that is always shown. Drawn here: the kernel indicator is `hidden` while unchecked.
 */
export const SelectOptionIndicator: FC<SelectOptionIndicatorProps> = () => {
  const testId = useTestId('option-indicator');
  const value = useContext(SelectOptionContext);
  const multiple = useSelectState(isMultiple) ?? false;
  const check = useSelectState((state, api) =>
    api.checked(state.draft ?? state.value, state.multiple, value),
  );

  return (
    <div data-testid={testId} className='absolute top-6 right-8 flex h-20 items-center justify-end'>
      <div
        aria-hidden
        data-slot='select-item-indicator'
        data-state={check}
        className={cn(
          'pointer-events-none flex items-center',
          !multiple &&
            'transition-[opacity,scale] duration-indicator ease-panel data-[state=unchecked]:scale-75 data-[state=unchecked]:opacity-0 motion-reduce:data-[state=unchecked]:scale-100',
        )}
      >
        {multiple ? (
          <Checkmark checkedState={check === 'checked'} />
        ) : (
          <Check className='icon-md' />
        )}
      </div>
    </div>
  );
};

SelectOptionIndicator.displayName = 'SelectOptionIndicator';
