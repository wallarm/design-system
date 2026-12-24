import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import * as DsIndex from '../../../components/Chat';
import { Drawer as DsDrawer, DrawerTrigger as DsDrawerTrigger } from '../../../components/Drawer';
import { lookParity } from '../../testing/lookParity';
import { Drawer, DrawerTrigger } from '../Drawer';
import * as LabIndex from './index';

// The lab Button's kernel owns the trigger's data-slot (`button`), see ChatTrigger.tsx. As in
// lab/components/Button's parity: `data-disabled` / `aria-disabled` and their recipe tokens are lab-only.
const base = {
  aliases: { 'chat-trigger': 'button' },
  ignoreAttrs: { button: ['data-disabled', 'aria-disabled'] },
  labOnlyClasses: {
    button: (el: Element) =>
      [...el.classList].filter(token => /^(aria|data)-disabled:/.test(token)).join(' '),
  },
};

describe('look parity with components/Chat', () => {
  it('the trigger', async () => {
    expect(
      await lookParity(
        <LabIndex.ChatTrigger data-testid='t' />,
        <DsIndex.ChatTrigger data-testid='t' />,
        base,
      ),
    ).toBe('');
  });

  it('the Ask Wally tooltip on hover', async () => {
    const prepare = async () => {
      await userEvent.hover(screen.getByTestId('t'));
      await screen.findByRole('tooltip');
    };
    expect(
      await lookParity(
        <LabIndex.ChatTrigger data-testid='t' />,
        <DsIndex.ChatTrigger data-testid='t' />,
        { ...base, prepare },
      ),
    ).toBe('');
  });

  it('the trigger under DrawerTrigger asChild, drawer open', async () => {
    expect(
      await lookParity(
        <Drawer open>
          <DrawerTrigger asChild>
            <LabIndex.ChatTrigger data-testid='t' />
          </DrawerTrigger>
        </Drawer>,
        <DsDrawer open>
          <DsDrawerTrigger asChild>
            <DsIndex.ChatTrigger data-testid='t' />
          </DsDrawerTrigger>
        </DsDrawer>,
        base,
      ),
    ).toBe('');
  });

  it('a header, a greeting with suggestions and a footer', async () => {
    const tree = (I: typeof LabIndex | typeof DsIndex) => (
      <I.Chat data-testid='chat' background='strong'>
        <I.ChatHeader>
          <I.ChatHeaderTitle />
          <I.ChatHeaderActions />
        </I.ChatHeader>
        <I.ChatBody>
          <I.ChatGreeting title='How can I help you today?'>
            <I.ChatSuggestions placement='greeting'>
              <I.ChatSuggestion>Explain this rule</I.ChatSuggestion>
            </I.ChatSuggestions>
          </I.ChatGreeting>
        </I.ChatBody>
        <I.ChatFooter />
      </I.Chat>
    );
    expect(await lookParity(tree(LabIndex), tree(DsIndex))).toBe('');
  });
});

describe('Public API', () => {
  it('exports what the DS exports; every part but the trigger is the DS one', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    const lab = new Map(Object.entries(LabIndex));
    for (const [name, part] of Object.entries(DsIndex)) {
      if (name !== 'ChatTrigger') expect(lab.get(name)).toBe(part);
    }
    expect(LabIndex.ChatTrigger).not.toBe(DsIndex.ChatTrigger);
  });
});

describe('ChatTrigger on the lab Tooltip', () => {
  it('keeps the open drawer state on the button over the tooltip state', async () => {
    render(
      <Drawer>
        <DrawerTrigger asChild>
          <LabIndex.ChatTrigger data-testid='t' />
        </DrawerTrigger>
      </Drawer>,
    );
    const button = screen.getByTestId('t');
    expect(button).toHaveAttribute('data-state', 'closed');
    await userEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(button).toHaveAttribute('data-state', 'open');
  });

  it('keeps a consumer id on the button and still anchors the tooltip', async () => {
    render(<LabIndex.ChatTrigger id='wally' data-testid='t' />);
    const button = screen.getByTestId('t');
    expect(button).toHaveAttribute('id', 'wally');
    await userEvent.hover(button);
    const tooltip = await screen.findByRole('tooltip');
    expect(button).toHaveAttribute('aria-describedby', tooltip.id);
  });
});
