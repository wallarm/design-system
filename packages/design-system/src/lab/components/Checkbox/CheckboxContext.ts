import { createContext, useContext } from 'react';

export type CheckboxGroupVariant = 'default' | 'card';

/** The enclosing CheckboxGroup's variant; `undefined` outside a group. */
export const CheckboxGroupContext = createContext<CheckboxGroupVariant | undefined>(undefined);

export const useCheckboxGroupVariant = () => useContext(CheckboxGroupContext);
