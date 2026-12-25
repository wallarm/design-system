import { createContext, useContext } from 'react';

import type { MenuState } from '../../../../components/FilterInput/types';

export const FilterInputMenuMotionContext = createContext<{ active: MenuState; handoff: boolean }>({
  active: 'closed',
  handoff: false,
});

/** Only the outer surfaces participate; nested value submenus keep their own motion. */
export const useFilterInputMenuMotion = (menu: MenuState) => {
  const { active, handoff } = useContext(FilterInputMenuMotionContext);
  const skip = active !== 'closed' && (handoff || active !== menu);
  return {
    'data-motion-handoff': skip || undefined,
    className: 'data-motion-handoff:transition-none data-motion-handoff:animate-none',
  };
};
