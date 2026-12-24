import type { ComponentPropsWithRef, FC } from 'react';

import { ListboxItemText } from '@wallarm-org/behaviors/react';

import { type TestableProps, useTestId } from '../../../utils/testId';
import { useListboxItemContext } from './ListboxContext';

export interface ListboxLabelProps extends ComponentPropsWithRef<'span'>, TestableProps {
  asChild?: boolean;
}

/** The option's text (SelectOptionText); it repeats the option's `data-state`. */
export const ListboxLabel: FC<ListboxLabelProps> = ({ 'data-testid': ownTestId, ...props }) => {
  const { value, disabled } = useListboxItemContext();
  const testId = useTestId('option-text', ownTestId);

  return <ListboxItemText {...props} value={value} disabled={disabled} data-testid={testId} />;
};

ListboxLabel.displayName = 'ListboxLabel';
