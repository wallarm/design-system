// The DS NavRail suite (components/NavRail/NavRail.test.tsx) on the lab twin, unchanged: the oracle.
import type { FC } from 'react';

import { describe, expect, it } from '@rstest/core';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';

import type { SvgIconProps } from '../../../icons';
import { Activity } from '../../../icons';
import { captureAnalyticsClicks } from '../../../testUtils/captureAnalyticsClicks';
import { NavRail, NavRailItem, NavRailSkeleton } from './index';

describe('Attribute pass-through', () => {
  it('forwards data-analytics-id to the default <a> branch', () => {
    render(
      <NavRail>
        <NavRailItem
          icon={Activity}
          label='Activity'
          href='/activity'
          data-testid='item-activity'
          data-analytics-id='NAV_ACTIVITY'
        />
      </NavRail>,
    );

    const item = screen.getByTestId('item-activity');
    expect(item.tagName).toBe('A');
    expect(item).toHaveAttribute('href', '/activity');
    expect(item).toHaveAttribute('data-analytics-id', 'NAV_ACTIVITY');
  });

  it('forwards data-analytics-props JSON payload verbatim', () => {
    const payload = JSON.stringify({ feature: 'nav', target: 'activity' });

    render(
      <NavRail>
        <NavRailItem
          icon={Activity}
          label='Activity'
          href='/activity'
          data-testid='item-activity'
          data-analytics-id='NAV_ACTIVITY'
          data-analytics-props={payload}
        />
      </NavRail>,
    );

    const item = screen.getByTestId('item-activity');
    expect(item).toHaveAttribute('data-analytics-id', 'NAV_ACTIVITY');
    expect(item).toHaveAttribute('data-analytics-props', payload);
  });

  it('forwards data-analytics-id through asChild to the consumer element', () => {
    render(
      <NavRail>
        <NavRailItem icon={Activity} label='Activity' asChild>
          <button type='button' data-testid='item-button' data-analytics-id='NAV_ACTIVITY_BTN'>
            Custom
          </button>
        </NavRailItem>
      </NavRail>,
    );

    const item = screen.getByTestId('item-button');
    expect(item.tagName).toBe('BUTTON');
    expect(item).toHaveAttribute('data-analytics-id', 'NAV_ACTIVITY_BTN');
  });

  it('preserves data-analytics-id when the item becomes active', () => {
    const { rerender } = render(
      <NavRail>
        <NavRailItem
          icon={Activity}
          label='Activity'
          href='/activity'
          data-testid='item-activity'
          data-analytics-id='NAV_ACTIVITY'
        />
      </NavRail>,
    );

    let item = screen.getByTestId('item-activity');
    expect(item).toHaveAttribute('data-analytics-id', 'NAV_ACTIVITY');
    expect(item).not.toHaveAttribute('aria-current');

    rerender(
      <NavRail>
        <NavRailItem
          icon={Activity}
          label='Activity'
          href='/activity'
          data-testid='item-activity'
          data-analytics-id='NAV_ACTIVITY'
          active
        />
      </NavRail>,
    );

    item = screen.getByTestId('item-activity');
    expect(item).toHaveAttribute('aria-current', 'page');
    expect(item).toHaveAttribute('data-analytics-id', 'NAV_ACTIVITY');
  });

  it('each item captures its own data-analytics-id via closest() across both branches', async () => {
    const captured = captureAnalyticsClicks();

    render(
      <NavRail>
        <NavRailItem
          icon={Activity}
          label='Activity'
          href='/activity'
          data-testid='item-activity'
          data-analytics-id='NAV_ACTIVITY'
          onClick={e => e.preventDefault()}
        />
        <NavRailItem icon={Activity} label='Reports' asChild>
          <button type='button' data-testid='item-reports' data-analytics-id='NAV_REPORTS'>
            Reports
          </button>
        </NavRailItem>
      </NavRail>,
    );

    await userEvent.click(screen.getByTestId('item-activity'));
    await userEvent.click(screen.getByTestId('item-reports'));

    expect(captured).toHaveBeenCalledWith('NAV_ACTIVITY');
    expect(captured).toHaveBeenCalledWith('NAV_REPORTS');
  });
});

describe('Avatar plate', () => {
  it('seats the icon on a plate when avatar is set', () => {
    render(
      <NavRail>
        <NavRailItem icon={Activity} label='Meow Meow' avatar data-testid='item-user' />
      </NavRail>,
    );

    expect(screen.getByTestId('item-user--avatar').querySelector('svg')).not.toBeNull();
  });

  it('fills the plate with the photo when avatarSrc is set', () => {
    render(
      <NavRail>
        <NavRailItem
          icon={Activity}
          label='Meow Meow'
          avatarSrc='/me.png'
          data-testid='item-user'
        />
      </NavRail>,
    );

    const img = screen.getByTestId('item-user--avatar--image');
    expect(img).toHaveAttribute('src', '/me.png');
    expect(img).toHaveAttribute('alt', '');
  });

  it('falls back to the icon when the photo fails to load', async () => {
    render(
      <NavRail>
        <NavRailItem
          icon={Activity}
          label='Meow Meow'
          avatarSrc='/broken.png'
          data-testid='item-user'
        />
      </NavRail>,
    );

    const img = screen.getByTestId('item-user--avatar--image');
    // Load first: while loading, the fallback is already visible, which would make the test vacuous.
    fireEvent.load(img);
    await waitFor(() => expect(img).toHaveAttribute('data-state', 'visible'));
    fireEvent.error(img);

    // Ark keeps the <img> mounted and hides it; the icon fallback shows instead.
    await waitFor(() => expect(img).toHaveAttribute('data-state', 'hidden'));
    const fallback = screen.getByTestId('item-user--avatar--fallback');
    expect(fallback).toHaveAttribute('data-state', 'visible');
    expect(fallback.querySelector('svg')).not.toBeNull();
  });

  it('forwards the item icon to the plate fallback', () => {
    const Custom: FC<SvgIconProps> = () => <svg data-testid='item-icon' />;
    render(
      <NavRail>
        <NavRailItem icon={Custom} label='Meow Meow' avatar data-testid='item-user' />
      </NavRail>,
    );
    const fallback = screen.getByTestId('item-user--avatar--fallback');
    expect(fallback).toContainElement(screen.getByTestId('item-icon'));
  });

  it('derives unique plate test ids from the item', () => {
    const { container } = render(
      <NavRail data-testid='rail'>
        <NavRailItem
          icon={Activity}
          label='Meow Meow'
          avatarSrc='/me.png'
          data-testid='item-user'
        />
      </NavRail>,
    );
    const ids = [...container.querySelectorAll('[data-testid]')].map(el =>
      el.getAttribute('data-testid'),
    );
    expect(new Set(ids).size).toBe(ids.length);
    expect(screen.getByTestId('item-user')).toContainElement(
      screen.getByTestId('item-user--avatar'),
    );
  });

  it('renders no plate by default', () => {
    render(
      <NavRail>
        <NavRailItem icon={Activity} label='Activity' data-testid='item-activity' />
      </NavRail>,
    );

    expect(screen.queryByTestId('item-activity--avatar')).toBeNull();
  });
});

describe('Branded frame style', () => {
  // jsdom applies no CSS, so these pin the branded: classes that make the look.
  it('keeps the active item brand while its tooltip marks it open', () => {
    render(
      <NavRail>
        <NavRailItem icon={Activity} label='Activity' active data-testid='item-activity' />
      </NavRail>,
    );

    expect(screen.getByTestId('item-activity')).toHaveClass(
      'branded:overlay-states-brand-active',
      'branded:data-[state=open]:overlay-states-brand-active',
      'branded:text-text-brand',
    );
  });

  it('brands only the plate of the user item, not its name', () => {
    render(
      <NavRail>
        <NavRailItem icon={Activity} label='Meow Meow' avatar data-testid='item-user' />
      </NavRail>,
    );

    const item = screen.getByTestId('item-user');
    expect(item).not.toHaveClass('branded:text-text-brand');
    expect(item).toHaveClass('branded:hover:overlay-states-brand-hover');
    // The fallback is the plate, so it carries the brand tint, stroke and icon colour.
    expect(screen.getByTestId('item-user--avatar--fallback')).toHaveClass(
      'branded:text-icon-brand',
      'branded:border-border-brand',
    );
  });
});

describe('Rail modes', () => {
  const renderRail = (props: {
    mode?: 'expanded' | 'collapsed' | 'compact';
    collapsed?: boolean;
  }) =>
    render(
      <NavRail {...props} data-testid='rail'>
        <NavRailItem icon={Activity} label='API Security' data-testid='item-api' />
        <NavRailItem icon={Activity} label='Meow Meow' avatar data-testid='item-user' />
      </NavRail>,
    );

  it('shows the label beside the icon when expanded', () => {
    renderRail({ mode: 'expanded' });
    expect(screen.getByTestId('rail')).toHaveAttribute('data-mode', 'expanded');
    expect(screen.getByTestId('item-api')).toHaveTextContent('API Security');
  });

  it('hides every label when collapsed', () => {
    renderRail({ mode: 'collapsed' });
    expect(screen.getByTestId('item-api--label')).toHaveAttribute('aria-hidden', 'true');
  });

  it('keeps the label under the icon when compact, except on the avatar item', () => {
    renderRail({ mode: 'compact' });
    expect(screen.getByTestId('rail')).toHaveAttribute('data-mode', 'compact');
    expect(screen.getByTestId('item-api')).toHaveTextContent('API Security');
    expect(screen.getByTestId('item-user--label')).toHaveAttribute('aria-hidden', 'true');
  });

  it('still honours the collapsed shorthand', () => {
    renderRail({ collapsed: true });
    expect(screen.getByTestId('rail')).toHaveAttribute('data-mode', 'collapsed');
  });

  it('lets mode win over the collapsed shorthand', () => {
    renderRail({ mode: 'compact', collapsed: true });
    expect(screen.getByTestId('rail')).toHaveAttribute('data-mode', 'compact');
  });
});

describe('Accessible names', () => {
  it('names icon-only items from the label when collapsed', () => {
    render(
      <NavRail mode='collapsed'>
        <NavRailItem icon={Activity} label='Activity' data-testid='item-activity' />
      </NavRail>,
    );
    expect(screen.getByTestId('item-activity')).toHaveAttribute('aria-label', 'Activity');
  });

  it('names the compact avatar item, which shows no label', () => {
    render(
      <NavRail mode='compact'>
        <NavRailItem icon={Activity} label='Meow Meow' avatar data-testid='item-user' />
        <NavRailItem icon={Activity} label='Activity' data-testid='item-activity' />
      </NavRail>,
    );
    expect(screen.getByTestId('item-user')).toHaveAttribute('aria-label', 'Meow Meow');
    expect(screen.getByTestId('item-activity')).not.toHaveAttribute('aria-label');
  });

  it("keeps the consumer's own aria-label", () => {
    render(
      <NavRail mode='collapsed'>
        <NavRailItem
          icon={Activity}
          label='Activity'
          aria-label='Open activity'
          data-testid='item'
        />
      </NavRail>,
    );
    expect(screen.getByTestId('item')).toHaveAttribute('aria-label', 'Open activity');
  });
});

describe('Tooltip', () => {
  it('preserves the item and label nodes across collapse and expansion', () => {
    const { rerender } = render(
      <NavRail mode='expanded'>
        <NavRailItem icon={Activity} label='Activity' href='#activity' data-testid='item' />
      </NavRail>,
    );
    const item = screen.getByTestId('item');
    const label = screen.getByTestId('item--label');
    item.focus();
    rerender(
      <NavRail mode='collapsed'>
        <NavRailItem icon={Activity} label='Activity' href='#activity' data-testid='item' />
      </NavRail>,
    );
    expect(screen.getByTestId('item')).toBe(item);
    expect(screen.getByTestId('item--label')).toBe(label);
    expect(label).toHaveAttribute('data-mode', 'collapsed');
    expect(item).toHaveFocus();
    rerender(
      <NavRail mode='expanded'>
        <NavRailItem icon={Activity} label='Activity' href='#activity' data-testid='item' />
      </NavRail>,
    );
    expect(screen.getByTestId('item--label')).toBe(label);
    expect(label).toHaveAttribute('aria-hidden', 'false');
  });

  it('holds the tooltip closed when expanded without a shortcut', () => {
    render(
      <NavRail mode='expanded'>
        <NavRailItem icon={Activity} label='Activity' data-testid='item' />
      </NavRail>,
    );
    // The stable tooltip trigger stays closed when there is nothing to add.
    expect(screen.getByTestId('item')).toHaveAttribute('data-state', 'closed');
  });

  it('shows only the shortcut in the tooltip when expanded with a shortcut', () => {
    render(
      <NavRail mode='expanded'>
        <NavRailItem icon={Activity} label='Activity' shortcut={['G', 'A']} data-testid='item' />
      </NavRail>,
    );
    // Tooltip is mounted — the trigger has data-state from Ark.
    expect(screen.getByTestId('item')).toHaveAttribute('data-state');
  });

  it('mounts a tooltip when collapsed (label + shortcut)', () => {
    render(
      <NavRail mode='collapsed'>
        <NavRailItem icon={Activity} label='Activity' shortcut={['G', 'A']} data-testid='item' />
      </NavRail>,
    );
    expect(screen.getByTestId('item')).toHaveAttribute('data-state');
  });

  it('mounts a tooltip for the collapsed item without a shortcut', () => {
    render(
      <NavRail mode='collapsed'>
        <NavRailItem icon={Activity} label='Activity' data-testid='item' />
      </NavRail>,
    );
    expect(screen.getByTestId('item')).toHaveAttribute('data-state');
  });

  it("mounts a tooltip on the compact avatar item showing the user's name", () => {
    render(
      <NavRail mode='compact'>
        <NavRailItem icon={Activity} label='Meow Meow' avatar data-testid='item-user' />
      </NavRail>,
    );
    // The avatar item hides its label in compact, so the tooltip must mount.
    expect(screen.getByTestId('item-user')).toHaveAttribute('data-state');
  });

  it('still opens after switching mode while hovered (regression)', () => {
    const { rerender } = render(
      <NavRail mode='collapsed'>
        <NavRailItem icon={Activity} label='Activity' data-testid='item' />
      </NavRail>,
    );
    // Collapsed: tooltip is mounted.
    expect(screen.getByTestId('item')).toHaveAttribute('data-state');

    // Switch to expanded: hold the tooltip closed without replacing its trigger.
    rerender(
      <NavRail mode='expanded'>
        <NavRailItem icon={Activity} label='Activity' data-testid='item' />
      </NavRail>,
    );
    expect(screen.getByTestId('item')).toHaveAttribute('data-state', 'closed');

    // Switch back to collapsed: pointerleave still clears Zag's hover state.
    rerender(
      <NavRail mode='collapsed'>
        <NavRailItem icon={Activity} label='Activity' data-testid='item' />
      </NavRail>,
    );
    expect(screen.getByTestId('item')).toHaveAttribute('data-state');
  });
});

describe('Compact skeleton', () => {
  it('sizes each bar 4px inside the 62x42 compact item', () => {
    render(
      <NavRail mode='compact' data-testid='rail'>
        <NavRailSkeleton count={2} />
      </NavRail>,
    );
    const bars = screen.getByTestId('rail--skeleton').children;
    expect(bars).toHaveLength(2);
    for (const bar of bars) {
      expect(bar).toHaveStyle({ '--skeleton-width': '54px', '--skeleton-height': '38px' });
    }
  });
});
