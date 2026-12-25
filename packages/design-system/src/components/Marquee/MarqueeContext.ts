import { createContext, useContext } from 'react';

export interface MarqueeContextValue {
  gap: 'sm' | 'md' | 'lg';
  decorative: boolean;
  fade: boolean;
  speed: number;
  reverse: boolean;
  stopped: boolean;
  paused: boolean;
  setPaused: (paused: boolean) => void;
  isStatic: boolean;
  pauseOnHover: boolean;
  focused: boolean;
  setFocused: (focused: boolean) => void;
  setHovered: (hovered: boolean) => void;
}
export const MarqueeContext = createContext<MarqueeContextValue | null>(null);
export const useMarqueeContext = () => useContext(MarqueeContext);
