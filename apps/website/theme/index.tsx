import './reactAriaPolyfill';
import './textRuler';

import { useLayoutEffect } from 'react';
import { BrowserOnly, useDark, usePage } from '@rspress/core/runtime';
import {
  Layout as OriginalLayout,
  Search as OriginalSearch,
  getCustomMDXComponent as originalMDXComponents,
  type RootProps,
} from '@rspress/core/theme-original';
import { DateFormatProvider } from '@wallarm-org/design-system/DateFormatProvider';
import { ThemeProvider, useTheme } from '@wallarm-org/design-system/ThemeProvider';
import { Toaster } from '@wallarm-org/design-system/Toast';
import { docParagraph } from './DocParagraph';
import { DocsOutline } from './DocsOutline';
import { DocTable } from './DocTable';
import { InlineCode } from './InlineCode';
import { NavBrand } from './NavBrand';
import { SearchSectionsHost } from './SearchSections';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';
import { SiteErrorBoundary } from './UtilityPages';

export * from '@rspress/core/theme-original';
// The home page: the landing (theme/landing). ./HomeHero.tsx is the previous hero, kept for
// reference and no longer mounted.
export { LandingHero as HomeHero } from './landing/LandingHero';

// The landing draws the whole home page itself: no stock background, feature cards or footer.
export const HomeBackground = () => null;
export const HomeFeature = () => null;
export const HomeFooter = () => null;

// Keeps the DS theme (<html data-theme>) in step with the Rspress appearance toggle.
function ThemeSync() {
  const dark = useDark();
  const { setTheme } = useTheme();
  useLayoutEffect(() => setTheme(dark ? 'dark' : 'light'), [dark, setTheme]);
  return null;
}

// No "Edit this page" anywhere: the site's readers are not its editors, and those who edit it
// know where the sources are.
export const EditLink = () => null;

export function Root({ children }: RootProps) {
  return (
    <ThemeProvider>
      <ThemeSync />
      <DateFormatProvider order='day-first'>
        <SiteErrorBoundary>{children}</SiteErrorBoundary>
      </DateFormatProvider>
      <BrowserOnly fallback={null}>{() => <Toaster />}</BrowserOnly>
    </ThemeProvider>
  );
}

// The right-hand column: the design system's TableOfContents and nothing else. The stock "Edit
// this page" link that sat under it is not for the site's readers.
export function Outline() {
  return <DocsOutline />;
}

// A whole-screen state (404) replaces the site frame: no header above it, no footer under it.
export function Layout(props: Parameters<typeof OriginalLayout>[0]) {
  const { pageType } = usePage().page;
  return (
    <OriginalLayout
      {...props}
      navTitle={<NavBrand />}
      bottom={pageType === '404' ? null : <SiteFooter />}
    />
  );
}

export { Sidebar } from './DocsSidebar';
export { LlmsContainer } from './PageActions';
export { DocFooter } from './PageNeighbors';
export { NotFoundLayout } from './UtilityPages';

// Rspress's map of Markdown elements to components, with inline code and tables drawn by the
// design system.
export function getCustomMDXComponent() {
  const base = originalMDXComponents();
  return {
    ...base,
    code: InlineCode,
    table: DocTable,
    p: docParagraph(base.p, base.strong),
  };
}

// One header for the whole site. The home page mounts its own floating copy (LandingHero); a
// whole-screen state has none.
export function Nav() {
  const { pageType } = usePage().page;
  return pageType === 'home' || pageType === '404' ? null : <SiteHeader />;
}

// Stock Search plus the section shortcuts (see SearchSectionsHost). Not on screen while the site
// header carries the design system's SearchModal; kept for the stock dialog and its tests.
export function Search() {
  return (
    <>
      <OriginalSearch />
      <SearchSectionsHost />
    </>
  );
}
