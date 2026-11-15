import { createContext, useContext } from 'react';

export interface ListboxItemContextValue {
  value: string;
  disabled: boolean;
}

/** The option's key and disabled flag, which the primitive's text, description and indicator need too. */
export const ListboxItemContext = createContext<ListboxItemContextValue>({
  value: '',
  disabled: false,
});

export const useListboxItemContext = () => useContext(ListboxItemContext);
