import { createContext, useContext } from 'react';

export interface ListboxItemContextValue {
  value: string;
  disabled: boolean;
}

/** The option's key and disabled flag, which the primitive's text, description and indicator need too. */
export const ListboxItemContext = createContext<ListboxItemContextValue | null>(null);

export const useListboxItemContext = (): ListboxItemContextValue => {
  const context = useContext(ListboxItemContext);
  if (!context) {
    throw new Error(
      'ListboxLabel, ListboxDescription and ListboxIndicator must be used inside a ListboxItem.',
    );
  }
  return context;
};
