import type { FC } from 'react';

import { ActionBarSelection, type ActionBarSelectionProps } from '../../ActionBar';

export interface TableActionBarSelectionProps extends ActionBarSelectionProps {}
/** Compose ActionBar parts freely; even nested parts read the table selection context. */
export const TableActionBarSelection: FC<TableActionBarSelectionProps> = props => (
  <ActionBarSelection {...props} />
);
TableActionBarSelection.displayName = 'TableActionBarSelection';
