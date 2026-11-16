import { createContext, useContext } from 'react';

export type ToggleGroupVariant = 'outline' | 'ghost';
export type ToggleGroupColor = 'brand' | 'neutral';
export type ToggleGroupSize = 'small' | 'medium' | 'large';

/** The look every item of the group takes (ToggleButton's `variant`, `color`, `size`). */
export interface ToggleGroupContextValue {
  variant: ToggleGroupVariant;
  color: ToggleGroupColor;
  size: ToggleGroupSize;
  /** The group sits in a lab Toolbar (in the DOM, not only in React): items rove with it. */
  inToolbar: boolean;
}

export const ToggleGroupContext = createContext<ToggleGroupContextValue>({
  variant: 'outline',
  color: 'brand',
  size: 'large',
  inToolbar: false,
});

export const useToggleGroupContext = () => useContext(ToggleGroupContext);
