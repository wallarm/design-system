import { createContext } from 'react';

/** The open tab of a component page; `null` outside PageTabs, where every tab shows. */
export const PageTabsContext = createContext<string | null>(null);
