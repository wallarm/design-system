// Lab-only checks; the DS tests run unchanged on the twin as `AppShell.ds.test.tsx`. The shell is
// the DS code re-exported; its stories compose the lab twins (story-content, NavRail, RemoteShell,
// ChatTrigger, WallyAssistant), so the stories are what is compared with the DS ones.
import type { FC } from 'react';
import { describe, expect, it } from '@rstest/core';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { composeStories } from 'storybook-react-rsbuild';
import * as DsIndex from '../../../components/AppShell';
import * as DsStories from '../../../components/AppShell/AppShell.stories';
import { labStory, renderStory } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import type { Equals } from '../../testing/typeEquals';
import * as Stories from './AppShell.stories';
import * as LabIndex from './index';
import {
  AppShell,
  AppShellAside,
  type AppShellAsideProps,
  AppShellHeader,
  type AppShellHeaderProps,
  type AppShellProps,
  AppShellRail,
  type AppShellRailProps,
  AppShellRemote,
  type AppShellRemoteProps,
} from './index';

// Composed: the DS stories read the router their own decorator provides.
const Ds = composeStories(DsStories) as unknown as Record<
  Exclude<keyof typeof DsStories, 'default'>,
  FC
>;
const flush = () => act(() => new Promise(resolve => setTimeout(resolve, 0)));

describe('Public API', () => {
  it('exports the DS AppShell parts and types', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    for (const name of Object.keys(DsIndex) as (keyof typeof DsIndex)[])
      expect(LabIndex[name]).toBe(DsIndex[name]);
    const same: [
      Equals<AppShellProps, DsIndex.AppShellProps>,
      Equals<AppShellHeaderProps, DsIndex.AppShellHeaderProps>,
      Equals<AppShellRailProps, DsIndex.AppShellRailProps>,
      Equals<AppShellRemoteProps, DsIndex.AppShellRemoteProps>,
      Equals<AppShellAsideProps, DsIndex.AppShellAsideProps>,
    ] = [true, true, true, true, true];
    expect(same).toEqual([true, true, true, true, true]);
  });
});

describe('look parity with components/AppShell', () => {
  it('the frame with an open aside', async () => {
    expect(
      await lookParity(
        <AppShell data-testid='s'>
          <AppShellHeader>h</AppShellHeader>
          <AppShellRail>r</AppShellRail>
          <AppShellRemote>c</AppShellRemote>
          <AppShellAside open>a</AppShellAside>
        </AppShell>,
        <DsIndex.AppShell data-testid='s'>
          <DsIndex.AppShellHeader>h</DsIndex.AppShellHeader>
          <DsIndex.AppShellRail>r</DsIndex.AppShellRail>
          <DsIndex.AppShellRemote>c</DsIndex.AppShellRemote>
          <DsIndex.AppShellAside open>a</DsIndex.AppShellAside>
        </DsIndex.AppShell>,
      ),
    ).toBe('');
  });

  // The whole story, composed on the lab twins, against the DS story. The DS Button carries no
  // data-slot and Ark renames a trigger's (`top-header-search`, `notification-center-trigger`,
  // `menu-trigger`, `tooltip-trigger`), while the lab Button keeps its kernel `button`: those
  // buttons pair by accessible name below instead.
  const TRIGGERS = [
    'button',
    'menu-trigger',
    'top-header-search',
    'notification-center-trigger',
    'tooltip-trigger',
  ];
  const mounted = async () => {
    await screen.findByRole('navigation');
    await flush();
  };
  const args = { ambient: true, loading: true };
  // WithAside adds the lab WallyAssistant, a streaming mock compared in WallyAssistant.test.tsx;
  // its frame (an open aside) is compared above.
  it.each(['Basic', 'Loading'] as const)('%s story', async name => {
    const DsStory = Ds[name] as FC<typeof args>;
    expect(
      await lookParity(labStory(Stories[name], args), <DsStory {...args} />, {
        ignoreSlots: TRIGGERS,
        prepare: mounted,
      }),
    ).toBe('');
  });

  // The second rail and the product page, after the rail opens a product (the DS e2e shot).
  it('Basic story after opening Edge', async () => {
    const opened = async () => {
      await mounted();
      await userEvent.click(screen.getByText('Edge'));
      await screen.findByRole('heading', { name: 'Overview' });
      await flush();
    };
    expect(
      await lookParity(labStory(Stories.Basic, args), <Ds.Basic />, {
        ignoreSlots: TRIGGERS,
        prepare: opened,
      }),
    ).toBe('');
  });

  // Every button by its accessible name: the same classes (bar the lab Button's disabled-state
  // recipe tokens, as Button.test.tsx).
  const buttonClasses = async () => {
    await mounted();
    return Object.fromEntries(
      screen.getAllByRole('button').map(button => [
        button.getAttribute('aria-label') ?? button.textContent,
        [...button.classList]
          .filter(token => !/^(aria|data)-disabled:/.test(token))
          .sort()
          .join(' '),
      ]),
    );
  };
  it.each(['Basic', 'Loading'] as const)('%s story buttons', async name => {
    const DsStory = Ds[name] as FC<typeof args>;
    const lab = render(labStory(Stories[name], args));
    const labButtons = await buttonClasses();
    lab.unmount();
    render(<DsStory {...args} />);
    expect(labButtons).toEqual(await buttonClasses());
  });
});

describe('AppShell stories', () => {
  it('WithAside: cascades the shell test id to its regions, ambient first', async () => {
    renderStory(Stories.WithAside, { ambient: true });
    const shell = await screen.findByTestId('app-shell');
    expect(shell.firstElementChild).toBe(screen.getByTestId('app-shell--ambient'));
    expect(screen.getByTestId('app-shell--remote')).toBeInTheDocument();
    expect(within(shell).getByRole('button', { name: 'Ask Wally' }).tagName).toBe('BUTTON');
  });

  it('Basic: a rail item opens its product in the remote', async () => {
    renderStory(Stories.Basic, { ambient: true });
    // The rail items are anchors without href (onClick only), as in the DS story.
    await userEvent.click(await screen.findByText('Edge'));
    const remote = screen.getByTestId('app-shell--remote');
    expect(await within(remote).findByRole('heading', { name: 'Overview' })).toBeInTheDocument();
  });

  it('forwards consumer attributes and refs to the regions', () => {
    const nodes: Record<string, Element | null> = {};
    render(
      <AppShell
        ref={el => {
          nodes.shell = el;
        }}
        data-testid='s'
        data-analytics-id='shell'
      >
        <AppShellRemote data-analytics-id='remote' />
        <AppShellAside open data-analytics-id='aside' aria-label='Wally'>
          panel
        </AppShellAside>
      </AppShell>,
    );
    expect(screen.getByTestId('s')).toHaveAttribute('data-analytics-id', 'shell');
    expect(nodes.shell).toBe(screen.getByTestId('s'));
    expect(screen.getByTestId('s--remote')).toHaveAttribute('data-analytics-id', 'remote');
    expect(screen.getByRole('complementary', { name: 'Wally' })).toHaveAttribute(
      'data-analytics-id',
      'aside',
    );
  });
});
