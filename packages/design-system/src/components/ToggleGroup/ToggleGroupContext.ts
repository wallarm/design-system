import { createContext, useContext } from 'react';

export interface ToggleGroupLook {
  variant: 'outline' | 'ghost';
  color: 'brand' | 'neutral';
  size: 'small' | 'medium' | 'large';
  attached: boolean;
  fullWidth: boolean;
  orientation: 'horizontal' | 'vertical';
}

export const ToggleGroupContext = createContext<ToggleGroupLook>({
  variant: 'outline',
  color: 'brand',
  size: 'large',
  attached: true,
  fullWidth: false,
  orientation: 'horizontal',
});

export const useToggleGroupLook = () => useContext(ToggleGroupContext);
