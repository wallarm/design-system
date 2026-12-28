import type { ReactElement } from 'react';

import { describe, expect, it, rs } from '@rstest/core';
import { render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';

import * as DsIndex from '../../../components/ChatPermissions';
import * as DsStories from '../../../components/ChatPermissions/ChatPermissions.stories';
import { labStory, storyComponent } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import * as LabStories from './ChatPermissions.stories';
import {
  ChatPermissions,
  ChatPermissionsContent,
  ChatPermissionsItem,
  ChatPermissionsTrigger,
} from './index';

// The DS parts' own slots are the kernel's in the lab (MIGRATION.md chat-permissions-api).
const ALIASES = {
  'chat-permissions-trigger': 'button',
  'chat-permissions-content': 'popover-content',
  'chat-permissions-item': 'switch',
};
// Ark-only markup on the DS side, the lab's own parts on the other; neither draws anything. The
// label's `<p>` is slotted only in the lab (`popover-title`): its classes are compared below.
const IGNORE = [
  'popover-trigger',
  'tooltip-trigger',
  'switch-input',
  'popover-positioner',
  'popover-title',
];

const open = async () => {
  await userEvent.click(screen.getByTestId('permissions--trigger'));
  await screen.findByTestId('permissions--content');
};

describe('ChatPermissions — look parity with components/ChatPermissions', () => {
  it.each(['AllOn', 'SomeOff', 'Analytics'] as const)(
    '%s: closed and open, every slot looks the same',
    async name => {
      const Ds = storyComponent(DsStories, name);
      const opts = {
        aliases: ALIASES,
        ignoreSlots: IGNORE,
        // As in lab/components/Button's parity: `data-disabled` / `aria-disabled` and their recipe tokens are lab-only.
        ignoreAttrs: { button: ['data-disabled', 'aria-disabled'] },
        labOnlyClasses: {
          button: (el: Element) =>
            [...el.classList].filter(token => /^(aria|data)-disabled:/.test(token)).join(' '),
        },
      };
      expect(await lookParity(labStory(Reflect.get(LabStories, name)), <Ds />, opts)).toBe('');
      expect(
        await lookParity(labStory(Reflect.get(LabStories, name)), <Ds />, {
          ...opts,
          prepare: open,
        }),
      ).toBe('');
    },
  );
});

describe('ChatPermissions — the label', () => {
  it('has the DS classes', async () => {
    const labelClass = async (tree: ReactElement) => {
      const { unmount } = render(tree);
      const content = await screen.findByTestId('permissions--content');
      const classes = content.querySelector('p')?.className;
      unmount();
      return classes;
    };
    const ds = await labelClass(
      <DsIndex.ChatPermissions data-testid='permissions' open>
        <DsIndex.ChatPermissionsTrigger />
        <DsIndex.ChatPermissionsContent>body</DsIndex.ChatPermissionsContent>
      </DsIndex.ChatPermissions>,
    );
    expect(
      await labelClass(
        <ChatPermissions data-testid='permissions' open>
          <ChatPermissionsTrigger />
          <ChatPermissionsContent>body</ChatPermissionsContent>
        </ChatPermissions>,
      ),
    ).toBe(ds);
  });
});

describe('ChatPermissions — lab', () => {
  it('lets onCheckedChange veto the toggle through details.cancel()', async () => {
    const onCheckedChange = rs.fn((_checked: boolean, details: { cancel: () => void }) =>
      details.cancel(),
    );
    render(
      <ChatPermissions data-testid='permissions' defaultOpen>
        <ChatPermissionsTrigger />
        <ChatPermissionsContent>
          <ChatPermissionsItem
            name='search_attacks'
            title='search_attacks'
            defaultChecked
            onCheckedChange={onCheckedChange}
          />
        </ChatPermissionsContent>
      </ChatPermissions>,
    );
    await userEvent.click(await screen.findByTestId('permissions--item'));
    expect(onCheckedChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ name: 'search_attacks' }),
    );
    expect(screen.getByTestId('permissions--item--input')).toBeChecked();
  });

  it('keeps the DS a11yMode: both track symbols stay mounted', async () => {
    const icons = async (tree: ReactElement) => {
      const { unmount } = render(tree);
      const svgs = (await screen.findByTestId('permissions--item--control')).querySelectorAll(
        'svg',
      );
      unmount();
      return svgs.length;
    };
    const ds = await icons(
      <DsIndex.ChatPermissions data-testid='permissions' open>
        <DsIndex.ChatPermissionsTrigger />
        <DsIndex.ChatPermissionsContent>
          <DsIndex.ChatPermissionsItem name='a' title='a' a11yMode defaultChecked />
        </DsIndex.ChatPermissionsContent>
      </DsIndex.ChatPermissions>,
    );
    expect(ds).toBe(2);
    expect(
      await icons(
        <ChatPermissions data-testid='permissions' open>
          <ChatPermissionsTrigger />
          <ChatPermissionsContent>
            <ChatPermissionsItem name='a' title='a' a11yMode defaultChecked />
          </ChatPermissionsContent>
        </ChatPermissions>,
      ),
    ).toBe(ds);
  });

  it('closes on Escape and gives focus back to the trigger', async () => {
    render(
      <ChatPermissions data-testid='permissions'>
        <ChatPermissionsTrigger />
        <ChatPermissionsContent>body</ChatPermissionsContent>
      </ChatPermissions>,
    );
    await open();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByTestId('permissions--content')).toBeNull());
    expect(screen.getByTestId('permissions--trigger')).toHaveFocus();
  });
});
