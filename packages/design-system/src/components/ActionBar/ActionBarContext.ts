import { createContext } from 'react';

export interface ActionBarContextValue {
  count: number;
  onClear?: () => void;
  onSelectAll?: () => void;
  allSelected?: boolean;
}

export const ActionBarContext = createContext<ActionBarContextValue | null>(null);
