import { type FC, useContext } from 'react';
import { SelectItemIndicator, useSelectState } from '@wallarm-org/behaviors/react';
import { Checkmark } from '../../../components/Checkmark';
import { Check } from '../../../icons';
import { useTestId } from '../../../utils/testId';
import { SelectOptionContext } from './SelectContext';

/** It takes no props. */
export type SelectOptionIndicatorProps = Record<string, never>;

const isMultiple = (state: { multiple: boolean }) => state.multiple;

/**
 * A check while its option is selected; with `multiple`, a checkbox that is always shown. The
 * multiple one is drawn here: the kernel indicator is `hidden` while unchecked, as Ark's.
 */
export const SelectOptionIndicator: FC<SelectOptionIndicatorProps> = () => {
  const testId = useTestId('option-indicator');
  const value = useContext(SelectOptionContext);
  const multiple = useSelectState(isMultiple) ?? false;
  const check = useSelectState((state, api) =>
    api.checked(state.draft ?? state.value, state.multiple, value),
  );

  return (
    <div data-testid={testId} className='flex items-center justify-end h-20 absolute top-6 right-8'>
      {multiple ? (
        <div
          aria-hidden
          data-slot='select-item-indicator'
          data-state={check}
          className='flex items-center pointer-events-none'
        >
          <Checkmark checkedState={check === 'checked'} />
        </div>
      ) : (
        <SelectItemIndicator aria-hidden className='flex items-center pointer-events-none'>
          <Check className='icon-md' />
        </SelectItemIndicator>
      )}
    </div>
  );
};

SelectOptionIndicator.displayName = 'SelectOptionIndicator';
