import { createContext, useContext } from 'react';

import type { AccordionVariant } from '../../../components/Accordion/AccordionContext';

export interface AccordionContextValue {
  variant: AccordionVariant;
}

export const AccordionContext = createContext<AccordionContextValue>({ variant: 'primary' });

export const useAccordionContext = () => useContext(AccordionContext);

export interface AccordionItemContextValue {
  value: string;
  disabled: boolean;
}

/** The item's key and disabled flag, which the primitive's trigger, indicator and content need too. */
export const AccordionItemContext = createContext<AccordionItemContextValue>({
  value: '',
  disabled: false,
});

export const useAccordionItemContext = () => useContext(AccordionItemContext);
