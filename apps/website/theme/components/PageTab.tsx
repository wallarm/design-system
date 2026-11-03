import { type ReactNode, useContext } from 'react';

import { PageTabsContext } from './pageTabsContext';

/** One panel of PageTabs: on the page only while its tab is open, so the outline lists it alone. */
export function PageTab({ name, children }: { name: string; children: ReactNode }) {
  const open = useContext(PageTabsContext);
  if (open !== null && open !== name) return null;
  return <>{children}</>;
}

PageTab.displayName = 'PageTab';

// Rspress injects markdown.globalComponents as default imports.
export default PageTab;
