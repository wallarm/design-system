import { type ReactNode, useState, useSyncExternalStore } from 'react';

import { Tabs, TabsList, TabsTrigger } from '@wallarm-org/design-system/Tabs';

import { PageTabsContext } from './pageTabsContext';

export interface PageTabsProps {
  /** Tab names, in order; the first one opens. */
  tabs: string[];
  /** The `PageTab` panels. */
  children: ReactNode;
}

const PARAM = 'tab';
const slug = (name: string) => name.toLowerCase();
// The address is read, never watched: only this component changes `?tab=`.
const noSubscription = () => () => {};
const askedTab = () => new URLSearchParams(window.location.search).get(PARAM);
// The server and the first client render agree on the first tab.
const askedOnServer = () => null;

/**
 * The tabs under a component page's title: Overview, Properties, Accessibility. One page and
 * one Markdown twin; the open tab is kept in the address (`?tab=properties`) so a link can point
 * at it. The Markdown output has no tabs: every panel follows the last.
 */
export function PageTabs({ tabs, children }: PageTabsProps) {
  const asked = useSyncExternalStore(noSubscription, askedTab, askedOnServer);
  const [picked, setPicked] = useState<string | null>(null);
  const open =
    tabs.find(name => name === picked) ?? tabs.find(name => slug(name) === asked) ?? tabs[0] ?? '';

  if (import.meta.env.SSG_MD) return <>{children}</>;

  const change = (name: string) => {
    setPicked(name);
    const url = new URL(window.location.href);
    if (name === tabs[0]) url.searchParams.delete(PARAM);
    else url.searchParams.set(PARAM, slug(name));
    url.hash = '';
    window.history.replaceState(window.history.state, '', url);
  };

  return (
    <PageTabsContext.Provider value={open}>
      <div className='rp-not-doc' data-slot='page-tabs'>
        <Tabs value={open} onChange={change}>
          {/* Flush with the page's left edge: the tabs line up with the title above them. */}
          <TabsList className='px-0'>
            {tabs.map(name => (
              <TabsTrigger key={name} value={name}>
                {name}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>
      {children}
    </PageTabsContext.Provider>
  );
}

PageTabs.displayName = 'PageTabs';

// Rspress injects markdown.globalComponents as default imports.
export default PageTabs;
