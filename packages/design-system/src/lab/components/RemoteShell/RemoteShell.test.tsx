// Lab-only checks; the DS tests run unchanged on the twin as `RemoteShell.ds.test.tsx`. The shell,
// its content and model are the DS files; the breadcrumb sits on the lab Breadcrumbs, the panel's
// header actions on the lab Button and Tooltip.
import { describe, expect, it, rs } from '@rstest/core';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { edgeNavConfig, StoryRouter } from '../../../components/AppShell/story-content';
import * as DsIndex from '../../../components/RemoteShell';
import * as DsStories from '../../../components/RemoteShell/RemoteShell.stories';
import { Filter } from '../../../icons';
import { labStory } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import * as LabIndex from './index';
import {
  type NavConfig,
  RemoteShell,
  RemoteShellBreadcrumb,
  RemoteShellContent,
  RemoteShellPanel,
} from './index';
import * as Stories from './RemoteShell.stories';

const flush = () => act(() => new Promise(resolve => setTimeout(resolve, 0)));
const noop = () => undefined;

describe('Public API', () => {
  it('exports what the DS index exports; all but the breadcrumb and panel are the DS ones', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    for (const name of [
      'RemoteShell',
      'RemoteShellContent',
      'findFirstLinkPath',
      'pushPathname',
      'useLocationPathname',
      'useRemoteShellContext',
    ] as const) {
      expect(Reflect.get(LabIndex, name)).toBe(Reflect.get(DsIndex, name));
    }
    expect(LabIndex.RemoteShellBreadcrumb).not.toBe(DsIndex.RemoteShellBreadcrumb);
    expect(LabIndex.RemoteShellPanel).not.toBe(DsIndex.RemoteShellPanel);
  });
});

describe('Look parity with components/RemoteShell stories', () => {
  // The DS half as the lab story renders it: on its own router.
  const ds = <StoryRouter initialPath='/edge/overview'>{labStory(DsStories.Basic)}</StoryRouter>;
  const opts = {
    // Ark's trigger renames the header action Button's slot (`tooltip-trigger`); the lab Tooltip
    // keeps the child's (`button`), as in the CodeSnippet twin. Both are the DS Button classes.
    aliases: { 'tooltip-trigger': 'button' },
    // The lab Button's part recipe tokens for `aria-disabled` / `data-disabled` (as Button.test.tsx).
    labOnlyClasses: {
      button: (el: Element) =>
        [...el.classList].filter(token => /^(aria|data)-disabled:/.test(token)).join(' '),
    },
  };
  // The router renders its tree a tick after mount. The page's lab Links carry the `button` slot
  // their ButtonRoot writes (the DS Link has none); Link.test.tsx compares them, so drop it here.
  const mounted = async () => {
    await screen.findByRole('navigation');
    // oxlint-disable-next-line wds/no-data-slot-locator -- the stray slot itself is what is dropped
    for (const link of document.querySelectorAll('a[data-slot=button]')) {
      link.removeAttribute('data-slot');
    }
  };
  it('Basic', async () => {
    expect(await lookParity(labStory(Stories.Basic), ds, { ...opts, prepare: mounted })).toBe('');
  });

  // Through a router link in the page, as a user would: the drill level, panel and breadcrumbs move.
  it.each(['Production → Services', 'Node 2 → Metrics'])('Basic after %s', async link => {
    const prepare = async () => {
      await userEvent.click(await screen.findByRole('link', { name: link }));
      await flush();
      // Drilled into a data plane: its scope switcher is in the trail.
      await screen.findByRole('button', { name: /Production/ });
      await mounted();
    };
    expect(await lookParity(labStory(Stories.Basic), ds, { ...opts, prepare })).toBe('');
  });

  it('loading panel and content', async () => {
    const lab = (
      <RemoteShell config={edgeNavConfig} pathname='/overview' onNavigate={noop}>
        <RemoteShellPanel isLoading />
        <RemoteShellBreadcrumb />
        <RemoteShellContent isLoading />
      </RemoteShell>
    );
    const ds = (
      <DsIndex.RemoteShell config={edgeNavConfig} pathname='/overview' onNavigate={noop}>
        <DsIndex.RemoteShellPanel isLoading />
        <DsIndex.RemoteShellBreadcrumb />
        <DsIndex.RemoteShellContent isLoading />
      </DsIndex.RemoteShell>
    );
    expect(await lookParity(lab, ds)).toBe('');
  });
});

describe('Header actions (lab Button and Tooltip)', () => {
  const withAction = (onClick: () => void, disabled = false): NavConfig => ({
    productLabel: 'Edge',
    productPath: '/edge',
    headerActions: [{ icon: Filter, label: 'Filter', onClick, disabled }],
    items: [{ type: 'link', id: 'overview', label: 'Overview', path: 'overview' }],
  });

  it('a labelled ghost button that names itself in a tooltip and runs its action', async () => {
    const onClick = rs.fn();
    render(
      <RemoteShell config={withAction(onClick)} pathname='/overview' onNavigate={noop}>
        <RemoteShellPanel />
      </RemoteShell>,
    );
    const button = screen.getByRole('button', { name: 'Filter' });
    expect(button).toHaveAttribute('data-slot', 'button');
    await userEvent.hover(button);
    expect(await screen.findByRole('tooltip', {}, { timeout: 1000 })).toHaveTextContent('Filter');
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('a disabled action does not run', async () => {
    const onClick = rs.fn();
    render(
      <RemoteShell config={withAction(onClick, true)} pathname='/overview' onNavigate={noop}>
        <RemoteShellPanel />
      </RemoteShell>,
    );
    const button = screen.getByRole('button', { name: 'Filter' });
    expect(button).toBeDisabled();
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('Breadcrumb (lab Breadcrumbs)', () => {
  it('a link segment navigates through the shell', async () => {
    const onNavigate = rs.fn();
    render(
      <RemoteShell
        data-testid='shell'
        config={edgeNavConfig}
        basePath='/edge'
        pathname='/edge/data-planes/production/services'
        onNavigate={onNavigate}
      >
        <RemoteShellBreadcrumb />
      </RemoteShell>,
    );
    const trail = screen.getByTestId('shell--breadcrumb');
    await userEvent.click(within(trail).getByRole('link', { name: 'Edge' }));
    expect(onNavigate).toHaveBeenLastCalledWith('/edge/');
  });

  it('the scope switcher opens the lab menu and switches the entity, keeping the child path', async () => {
    const onNavigate = rs.fn();
    render(
      <RemoteShell
        data-testid='shell'
        config={edgeNavConfig}
        basePath='/edge'
        pathname='/edge/data-planes/production/services'
        onNavigate={onNavigate}
      >
        <RemoteShellBreadcrumb />
      </RemoteShell>,
    );
    const trail = screen.getByTestId('shell--breadcrumb');
    await userEvent.click(within(trail).getByRole('button', { name: /Production/ }));
    const menu = screen.getByRole('menu');
    await userEvent.click(within(menu).getByText('Staging'));
    expect(onNavigate).toHaveBeenLastCalledWith('/edge/data-planes/staging/services');
    await flush();
    expect(screen.queryByRole('menu')).toBe(null);
  });
});

describe('Analytics pass-through', () => {
  it('forwards data-analytics-id to the breadcrumb and panel roots', () => {
    render(
      <RemoteShell
        data-testid='shell'
        config={edgeNavConfig}
        pathname='/overview'
        onNavigate={noop}
      >
        <RemoteShellPanel data-analytics-id='SHELL_PANEL' />
        <RemoteShellBreadcrumb data-analytics-id='SHELL_TRAIL' />
      </RemoteShell>,
    );
    expect(screen.getByTestId('shell--panel')).toHaveAttribute('data-analytics-id', 'SHELL_PANEL');
    expect(screen.getByTestId('shell--breadcrumb')).toHaveAttribute(
      'data-analytics-id',
      'SHELL_TRAIL',
    );
  });
});
