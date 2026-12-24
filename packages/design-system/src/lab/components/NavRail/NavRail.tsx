import type { FC, HTMLAttributes, KeyboardEvent, ReactNode, Ref } from 'react';

import { createParts } from '@wallarm-org/behaviors/react';

import { navRailVariants } from '../../../components/NavRail/classes';
import {
  NavRailContextProvider,
  type NavRailMode,
} from '../../../components/NavRail/NavRailContext';
import { cn } from '../../../utils/cn';
import { type TestableProps, TestIdProvider } from '../../../utils/testId';
import { navRail } from './navRail.primitive';

export const NavRailParts = createParts(navRail, { root: 'nav', item: 'a' });

export interface NavRailProps extends HTMLAttributes<HTMLElement>, TestableProps {
  ref?: Ref<HTMLElement>;
  children?: ReactNode;
  /**
   * How the rail lays out its items: `expanded` (icon beside label), `collapsed` (icon only) or
   * `compact` (icon over a short label). Wins over `collapsed` when both are set.
   */
  mode?: NavRailMode;
  /** Shorthand for `mode='collapsed'`, kept so existing hosts keep working. Prefer `mode`. */
  collapsed?: boolean;
}

// The DS rail's handoff to the NavPanel (no lab twin yet): ArrowRight focuses the panel's stop.
const focusPanel = () =>
  document
    .querySelector<HTMLElement>('[data-slot="nav-panel"]')
    ?.querySelector<HTMLElement>('[tabindex="0"]')
    ?.focus();

// After Enter navigates, the DS focuses the panel's first item or Back once it renders (2 s).
// ponytail: a page-wide observer, as the DS; a NavPanel twin on roving focus can take it over.
function focusPanelAfterNav() {
  const observer = new MutationObserver(() => {
    const target = document
      .querySelector<HTMLElement>('[data-slot="nav-panel"]')
      ?.querySelector<HTMLElement>('[data-slot="nav-panel-item"], [data-slot="nav-panel-back"]');
    if (!target) return;
    target.setAttribute('tabindex', '0');
    target.focus();
    observer.disconnect();
  });
  observer.observe(document.body, { childList: true, subtree: true });
  setTimeout(() => observer.disconnect(), 2000);
}

/**
 * DS NavRail on a lab-local roving-focus primitive (`navRail.primitive.ts`): one tab stop for the
 * items, Up/Down wrap, Home/End, the stop seeded on the active item, ArrowRight into the NavPanel.
 */
export const NavRail: FC<NavRailProps> = ({
  ref,
  mode: modeProp,
  collapsed = false,
  className,
  children,
  onKeyDown,
  'data-testid': testId,
  ...props
}) => {
  const mode: NavRailMode = modeProp ?? (collapsed ? 'collapsed' : 'expanded');
  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    const { target } = event;
    const item = target instanceof Element && target.closest('[data-slot="nav-rail-item"]');
    if (!(item instanceof HTMLElement)) return;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      focusPanel();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      item.click();
      focusPanelAfterNav();
    }
  };

  return (
    <TestIdProvider value={testId}>
      <NavRailContextProvider value={{ mode }}>
        <NavRailParts.Root
          {...props}
          ref={ref}
          aria-label='Global navigation'
          data-slot='nav-rail'
          data-mode={mode}
          data-testid={testId}
          className={cn(navRailVariants({ mode }), className)}
          onKeyDown={handleKeyDown}
        >
          {children}
        </NavRailParts.Root>
      </NavRailContextProvider>
    </TestIdProvider>
  );
};

NavRail.displayName = 'NavRail';
