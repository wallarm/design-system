import { createContext, useContext } from 'react';

export type RadioGroupVariant = 'default' | 'card';

/** The enclosing RadioGroup's variant. */
export const RadioGroupContext = createContext<RadioGroupVariant>('default');

export const useRadioGroupVariant = () => useContext(RadioGroupContext);

export interface RadioGroupItemContextValue {
  value: string;
  disabled: boolean;
}

/** The item's key and disabled flag, which the primitive's indicator, text and description need too. */
export const RadioGroupItemContext = createContext<RadioGroupItemContextValue>({
  value: '',
  disabled: false,
});

export const useRadioGroupItemContext = () => useContext(RadioGroupItemContext);
