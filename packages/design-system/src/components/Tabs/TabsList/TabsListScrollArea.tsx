import type { FC, ReactNode } from 'react';

import { tabsListScrollAreaClassNames } from '../classes';
import { useTabsSharedContext } from '../TabsSharedContext';

interface TabsListScrollAreaProps {
  children: ReactNode;
}

export const TabsListScrollArea: FC<TabsListScrollAreaProps> = ({ children }) => {
  const { scrollRef } = useTabsSharedContext();

  return (
    <div ref={scrollRef} className={tabsListScrollAreaClassNames}>
      {children}
    </div>
  );
};

TabsListScrollArea.displayName = 'TabsListScrollArea';
