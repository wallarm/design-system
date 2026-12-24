import { describe, expect, it, rs } from '@rstest/core';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Button as DsButton } from '../../../components/Button';
import { EmptyStateMessage, EmptyStateTitle } from '../../../components/EmptyState';
import * as DsIndex from '../../../components/NotificationCenter';
import {
  TabsContent as DsTabsContent,
  TabsTrigger as DsTabsTrigger,
} from '../../../components/Tabs';
import { Settings } from '../../../icons';
import { lookParity } from '../../testing/lookParity';
import { scrollAreaParity } from '../../testing/scrollAreaParity';
import { Button } from '../Button';
import { TabsContent, TabsTrigger } from '../Tabs';
import * as LabIndex from './index';

type Kit = {
  I: typeof LabIndex | typeof DsIndex;
  Btn: typeof Button | typeof DsButton;
  Trigger: typeof TabsTrigger | typeof DsTabsTrigger;
  Content: typeof TabsContent | typeof DsTabsContent;
};
const LAB: Kit = { I: LabIndex, Btn: Button, Trigger: TabsTrigger, Content: TabsContent };
const DS: Kit = { I: DsIndex, Btn: DsButton, Trigger: DsTabsTrigger, Content: DsTabsContent };

const NOW = Date.now();

// The Basic story's inbox, open: header with both actions, tabs, an unread item with an action.
const inbox = ({ I, Btn, Trigger, Content }: Kit, open = true, defaultTab = 'new') => (
  <I.NotificationCenter data-testid='nc' open={open}>
    <I.NotificationCenterTrigger count={5} />
    <I.NotificationCenterContent>
      <I.NotificationCenterHeader>
        <I.NotificationCenterTitle />
        <I.NotificationCenterHeaderActions>
          <I.NotificationCenterHeaderAction>Mark all as read</I.NotificationCenterHeaderAction>
          <I.NotificationCenterHeaderAction asChild aria-label='Notification settings'>
            <a href='#notification-settings'>
              <Settings />
            </a>
          </I.NotificationCenterHeaderAction>
        </I.NotificationCenterHeaderActions>
      </I.NotificationCenterHeader>
      <I.NotificationCenterTabs defaultValue={defaultTab}>
        <I.NotificationCenterTabsList>
          <Trigger value='new'>New</Trigger>
          <Trigger value='read'>Read</Trigger>
        </I.NotificationCenterTabsList>
        <Content value='new'>
          <I.NotificationCenterBody>
            <I.NotificationCenterList>
              <I.NotificationCenterItem unread data-testid='nc--item-patch'>
                <I.NotificationCenterItemTitle>
                  Apply a virtual patch?
                </I.NotificationCenterItemTitle>
                <I.NotificationCenterItemTime value={NOW - 3 * 60_000} />
                <I.NotificationCenterItemDescription>
                  Wally drafted a patch.
                </I.NotificationCenterItemDescription>
                <I.NotificationCenterItemActions>
                  {/* The DS Button has no slot of its own; the lab one has the kernel's. */}
                  <Btn size='small' data-slot='button'>
                    Approve
                  </Btn>
                </I.NotificationCenterItemActions>
              </I.NotificationCenterItem>
            </I.NotificationCenterList>
          </I.NotificationCenterBody>
        </Content>
        <Content value='read'>
          <I.NotificationCenterBody>
            <I.NotificationCenterList>
              <I.NotificationCenterItem data-testid='nc--item-node'>
                <I.NotificationCenterItemTitle>Node is back online</I.NotificationCenterItemTitle>
                <I.NotificationCenterItemTime value={NOW - 24 * 3_600_000} />
              </I.NotificationCenterItem>
            </I.NotificationCenterList>
          </I.NotificationCenterBody>
        </Content>
      </I.NotificationCenterTabs>
    </I.NotificationCenterContent>
  </I.NotificationCenter>
);

const loading = ({ I }: Kit) => (
  <I.NotificationCenter data-testid='nc' open>
    <I.NotificationCenterTrigger />
    <I.NotificationCenterContent>
      <I.NotificationCenterHeader>
        <I.NotificationCenterTitle />
      </I.NotificationCenterHeader>
      <I.NotificationCenterBody>
        <I.NotificationCenterSkeleton rows={2} />
      </I.NotificationCenterBody>
    </I.NotificationCenterContent>
  </I.NotificationCenter>
);

const empty = ({ I }: Kit) => (
  <I.NotificationCenter data-testid='nc' open>
    <I.NotificationCenterContent>
      <I.NotificationCenterBody>
        <I.NotificationCenterEmpty>
          <EmptyStateMessage>
            <EmptyStateTitle>You're all caught up</EmptyStateTitle>
          </EmptyStateMessage>
        </I.NotificationCenterEmpty>
      </I.NotificationCenterBody>
    </I.NotificationCenterContent>
  </I.NotificationCenter>
);

const scroll = scrollAreaParity();
const base = {
  ...scroll,
  // The kernel parts own their data-slot: the bell and header actions are the lab Button's
  // (`button`, as the lab ChatTrigger), the content and title the lab Popover's, the body the lab
  // ScrollArea root's. No DS class reads the NotificationCenter slots.
  aliases: {
    'notification-center-trigger': 'button',
    'notification-center-header-action': 'button',
    'notification-center-content': 'popover-content',
    'notification-center-title': 'popover-title',
    'notification-center-body': 'scroll-area',
  },
  ignoreAttrs: { button: ['data-disabled', 'aria-disabled'] },
  labOnlyClasses: {
    ...scroll.labOnlyClasses,
    button: (el: Element) =>
      [...el.classList].filter(token => /^(aria|data)-disabled:/.test(token)).join(' '),
  },
};

describe('look parity with components/NotificationCenter', () => {
  it('the closed bell with a count', async () => {
    expect(await lookParity(inbox(LAB, false), inbox(DS, false), base)).toBe('');
  });

  it('open on the New tab', async () => {
    expect(await lookParity(inbox(LAB), inbox(DS), base)).toBe('');
  });

  it('open on the Read tab', async () => {
    expect(await lookParity(inbox(LAB, true, 'read'), inbox(DS, true, 'read'), base)).toBe('');
  });

  it('loading', async () => {
    expect(await lookParity(loading(LAB), loading(DS), base)).toBe('');
  });

  it('empty', async () => {
    expect(await lookParity(empty(LAB), empty(DS), base)).toBe('');
  });

  it('the bell tooltip on keyboard focus', async () => {
    const prepare = async () => {
      await userEvent.tab();
      await screen.findByTestId('nc--trigger--content');
    };
    expect(await lookParity(inbox(LAB, false), inbox(DS, false), { ...base, prepare })).toBe('');
  });

  it('the exact time tooltip on hover', async () => {
    const prepare = async () => {
      await userEvent.hover(screen.getByTestId('nc--item-patch--time'));
      await screen.findByTestId('nc--item-patch--time--content');
    };
    expect(await lookParity(inbox(LAB), inbox(DS), { ...base, prepare })).toBe('');
  });
});

describe('Public API', () => {
  it('exports what the DS exports; the list and item parts are the DS ones', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    for (const name of [
      'NotificationCenterList',
      'NotificationCenterItem',
      'NotificationCenterItemDescription',
      'NotificationCenterItemActions',
    ] as const) {
      expect(Reflect.get(LabIndex, name)).toBe(Reflect.get(DsIndex, name));
    }
  });
});

describe('On the lab Popover, Tabs and ScrollArea', () => {
  it('names the dialog by the title through the kernel id', () => {
    render(inbox(LAB));
    const title = screen.getByTestId('nc--title');
    expect(title.tagName).toBe('H2');
    expect(screen.getByTestId('nc--content')).toHaveAttribute('aria-labelledby', title.id);
  });

  it('the title card closes it as a close button: reason close-press', async () => {
    const onOpenChange = rs.fn();
    render(
      <LabIndex.NotificationCenter data-testid='nc' defaultOpen onOpenChange={onOpenChange}>
        <LabIndex.NotificationCenterContent>
          <LabIndex.NotificationCenterItem>
            <LabIndex.NotificationCenterItemTitle>Open</LabIndex.NotificationCenterItemTitle>
          </LabIndex.NotificationCenterItem>
        </LabIndex.NotificationCenterContent>
      </LabIndex.NotificationCenter>,
    );
    await userEvent.click(screen.getByText('Open'));
    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: 'close-press' }),
    );
  });

  it('the panel and viewport classes select real nodes (data-slot, not Ark data-part)', () => {
    render(inbox(LAB));
    const tabs = screen.getByTestId('nc--tabs');
    const panel = screen.getByTestId('nc--tabs--content');
    expect(panel.parentElement).toBe(tabs);
    expect(panel).toHaveAttribute('data-slot', 'tabs-content');
    expect(tabs.className).toContain('[&>[data-slot=tabs-content]]:flex-1');
    const body = screen.getByTestId('nc--body');
    // oxlint-disable-next-line wds/no-data-slot-locator -- the slot selector the class uses is the subject
    const viewport = body.querySelector(':scope > [data-slot=scroll-area-viewport]');
    expect(viewport).not.toBeNull();
    expect(body.className).toContain('[&>[data-slot=scroll-area-viewport]]:flex-1');
  });
});
