import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';

import { NavPanelGroup } from './NavPanelGroup';
import { NavPanelGroupContent } from './NavPanelGroupContent';
import { NavPanelGroupLabel } from './NavPanelGroupLabel';

describe('NavPanelGroupContent', () => {
  it('makes closed descendants inert and restores them when reopened', async () => {
    render(
      <NavPanelGroup>
        <NavPanelGroupLabel>Settings</NavPanelGroupLabel>
        <NavPanelGroupContent data-testid='content' data-analytics-id='settings-content'>
          <a href='#profile'>Profile</a>
        </NavPanelGroupContent>
      </NavPanelGroup>,
    );

    const content = screen.getByTestId('content');
    const link = screen.getByRole('link', { name: 'Profile' });
    const trigger = screen.getByRole('button', { name: 'Settings' });

    expect(content).toHaveAttribute('data-state', 'closed');
    expect(link.closest('[inert]')).not.toBeNull();
    expect(content).toHaveAttribute('data-analytics-id', 'settings-content');

    await userEvent.click(trigger);

    expect(content).toHaveAttribute('data-state', 'open');
    expect(link.closest('[inert]')).toBeNull();
    expect(trigger).toHaveAttribute('aria-controls', content.id);

    await userEvent.click(trigger);

    expect(link.closest('[inert]')).not.toBeNull();
    expect(content).toContainElement(link);
  });
});
