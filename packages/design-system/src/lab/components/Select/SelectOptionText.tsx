import type { ComponentPropsWithRef, FC } from 'react';

import { SelectItemText } from '@wallarm-org/behaviors/react';

import { useTestId } from '../../../utils/testId';

export type SelectOptionTextProps = Omit<ComponentPropsWithRef<'span'>, 'className'>;

/** The option's label. */
export const SelectOptionText: FC<SelectOptionTextProps> = props => {
  const testId = useTestId('option-text');

  return <SelectItemText {...props} data-testid={testId} />;
};

SelectOptionText.displayName = 'SelectOptionText';
