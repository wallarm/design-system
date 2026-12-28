import type { ComponentPropsWithRef, FC } from 'react';

import { SelectItemText } from '@wallarm-org/behaviors/react';

import { useTestId } from '../../../utils/testId';

export type SelectOptionDescriptionProps = Omit<ComponentPropsWithRef<'span'>, 'className'>;

/** A second line under the label (Ark's ItemText, as the DS). */
export const SelectOptionDescription: FC<SelectOptionDescriptionProps> = props => {
  const testId = useTestId('option-description');

  return (
    <SelectItemText
      {...props}
      data-testid={testId}
      className='grow basis-full font-sans text-xs text-text-secondary'
    />
  );
};

SelectOptionDescription.displayName = 'SelectOptionDescription';
