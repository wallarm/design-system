import { createContext, useContext } from 'react';

interface DropdownMenuContextValue {
  isNested: boolean;
}

/** Set by every DropdownMenu for what it holds: a DropdownMenu inside one is a submenu. */
export const DropdownMenuContext = createContext<DropdownMenuContextValue | null>(null);

export const useDropdownMenuContext = () => useContext(DropdownMenuContext);
