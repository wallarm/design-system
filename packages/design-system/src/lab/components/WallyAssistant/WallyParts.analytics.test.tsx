// components/WallyAssistant/parts/parts.analytics.test.tsx on the lab twin: only the import lines change,
// and a permission row's attributes are read off its switch `--input` (chat-permissions-api #3).
import { createRef, type ReactElement } from 'react';

import { describe, expect, it, rs } from '@rstest/core';
import { render as rtlRender, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';

import { DEFAULT_CHAT_LABELS } from '../../../components/WallyAssistant/model/labels';
import type {
  ChatContextItem,
  ChatItemAttributes,
  ChatSuggestionItem,
  ChatToolPermission,
} from '../../../components/WallyAssistant/model/model';
import { WallyContextChip } from '../../../components/WallyAssistant/parts/WallyContextChip';
import { captureAnalyticsClicks } from '../../../testUtils/captureAnalyticsClicks';
import { TestIdProvider } from '../../../utils/testId';
import { ChatPermissionsTrigger } from '../ChatPermissions';
import { WallyPermissionsMenu } from './WallyPermissionsMenu';
import { WallySuggestions } from './WallySuggestions';

const wrap = (ui: ReactElement) => <TestIdProvider value='w'>{ui}</TestIdProvider>;
const render = (ui: ReactElement) => {
  const r = rtlRender(wrap(ui));
  return { ...r, rerender: (next: ReactElement) => r.rerender(wrap(next)) };
};

const PROPS = '{"q":"a \\"b\\" ü"}';
const tagged = (id: string): ChatItemAttributes => ({
  'data-analytics-id': id,
  'data-analytics-props': PROPS,
});

describe('WallySuggestions — item attributes', () => {
  const items: ChatSuggestionItem[] = [{ id: 's1', label: 'Why?', attributes: tagged('SUGGEST') }];

  it('lands on the pill button, verbatim, and survives disabled → enabled', () => {
    const { rerender } = render(
      <WallySuggestions
        items={items}
        placement='footer'
        label='Suggestions'
        disabled
        onSelect={() => undefined}
      />,
    );
    const pill = screen.getByTestId(/--suggestion-0$/);
    expect(pill.tagName).toBe('BUTTON');
    expect(pill).toHaveAttribute('data-analytics-id', 'SUGGEST');
    expect(pill.getAttribute('data-analytics-props')).toBe(PROPS);
    rerender(
      <WallySuggestions
        items={items}
        placement='footer'
        label='Suggestions'
        onSelect={() => undefined}
      />,
    );
    expect(screen.getByTestId(/--suggestion-0$/)).toHaveAttribute('data-analytics-id', 'SUGGEST');
    expect(screen.getByTestId(/--suggestion-0$/)).toBeEnabled();
  });

  it('attributes cannot replace the test id or the disabled state', () => {
    // The type has no `disabled`: a JS caller can still pass it.
    const hostile: ChatItemAttributes = { 'data-testid': 'evil' };
    Reflect.set(hostile, 'disabled', false);
    render(
      <WallySuggestions
        items={[{ id: 's1', label: 'Why?', attributes: hostile }]}
        placement='footer'
        label='Suggestions'
        disabled
        onSelect={() => undefined}
      />,
    );
    expect(screen.getByTestId(/--suggestion-0$/)).toBeDisabled();
    expect(screen.queryByTestId('evil')).toBeNull();
  });

  it('a click selects the item', async () => {
    const onSelect = rs.fn();
    render(
      <WallySuggestions items={items} placement='footer' label='Suggestions' onSelect={onSelect} />,
    );
    await userEvent.click(screen.getByTestId(/--suggestion-0$/));
    expect(onSelect).toHaveBeenCalledWith(items[0]);
  });
});

describe('WallyContextChip — item attributes', () => {
  const item: ChatContextItem = { id: 'c1', label: 'Rule 42', attributes: tagged('CHIP_REMOVE') };

  it('lands on the remove button, not on the badge', () => {
    render(
      <WallyContextChip index={0} item={item} label='Remove Rule 42' onRemove={() => undefined} />,
    );
    const remove = screen.getByRole('button', { name: 'Remove Rule 42' });
    expect(remove).toHaveAttribute('data-analytics-id', 'CHIP_REMOVE');
    expect(remove.getAttribute('data-analytics-props')).toBe(PROPS);
    expect(screen.getByTestId(/--context-0$/)).not.toHaveAttribute('data-analytics-id');
  });
});

describe('WallyPermissionsMenu — item attributes and trigger slot', () => {
  const deny: ChatToolPermission = {
    id: 'deny',
    title: 'propose_add_to_denylist',
    allowed: false,
    attributes: tagged('PERM'),
  };
  const items: ChatToolPermission[] = [deny];

  it('row attributes land on the switch root, survive a toggle, and resolve one click', async () => {
    const spy = captureAnalyticsClicks();
    const onChange = rs.fn();
    const { rerender } = render(
      <WallyPermissionsMenu items={items} labels={DEFAULT_CHAT_LABELS} onChange={onChange} />,
    );
    await userEvent.click(screen.getByRole('button', { name: DEFAULT_CHAT_LABELS.permissions }));
    const row = screen.getByTestId(/--item-0--input$/);
    expect(row).toHaveAttribute('data-analytics-id', 'PERM');
    expect(row.getAttribute('data-analytics-props')).toBe(PROPS);
    await userEvent.click(row);
    expect(onChange).toHaveBeenCalledWith(deny, true);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith('PERM');
    rerender(
      <WallyPermissionsMenu
        items={[{ ...deny, allowed: true }]}
        labels={DEFAULT_CHAT_LABELS}
        onChange={onChange}
      />,
    );
    expect(screen.getByTestId(/--item-0--input$/)).toHaveAttribute('data-analytics-id', 'PERM');
  });

  it('trigger replaces only the trigger; the rows still render', async () => {
    render(
      <WallyPermissionsMenu
        items={items}
        labels={DEFAULT_CHAT_LABELS}
        onChange={() => undefined}
        trigger={
          <ChatPermissionsTrigger
            aria-label='Permissions'
            data-testid='trig'
            data-analytics-id='TRIG'
          />
        }
      />,
    );
    const trigger = screen.getByTestId('trig');
    expect(trigger).toHaveAttribute('data-analytics-id', 'TRIG');
    await userEvent.click(trigger);
    expect(screen.getByTestId(/--item-0$/)).toBeInTheDocument();
  });
});

describe('item attributes cannot override DS-owned props (final review)', () => {
  // The type has no `disabled`: a JS caller can still pass it.
  const hostile: ChatItemAttributes = { 'data-testid': 'evil', 'data-analytics-id': 'X' };
  Reflect.set(hostile, 'disabled', true);

  it('context chip remove keeps its DS test id and stays enabled', () => {
    render(
      <WallyContextChip
        index={0}
        item={{ id: 'c1', label: 'Rule 42', attributes: hostile }}
        label='Remove Rule 42'
        onRemove={() => undefined}
      />,
    );
    const remove = screen.getByRole('button', { name: 'Remove Rule 42' });
    expect(remove).toHaveAttribute('data-testid', 'w--context-0--close');
    expect(remove).toBeEnabled();
    expect(remove).toHaveAttribute('data-analytics-id', 'X');
  });

  it('permission row keeps its DS test id and stays enabled', async () => {
    render(
      <WallyPermissionsMenu
        items={[{ id: 'deny', title: 'deny', allowed: false, attributes: hostile }]}
        labels={DEFAULT_CHAT_LABELS}
        onChange={() => undefined}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: DEFAULT_CHAT_LABELS.permissions }));
    expect(screen.queryByTestId('evil')).toBeNull();
    const row = screen.getByTestId(/--item-0$/);
    expect(row).not.toHaveAttribute('data-disabled');
  });

  it('chip attributes survive a re-render of the chip list', () => {
    const item: ChatContextItem = { id: 'c1', label: 'Rule 42', attributes: tagged('CHIP') };
    const { rerender } = render(
      <WallyContextChip index={0} item={item} label='Remove Rule 42' onRemove={() => undefined} />,
    );
    rerender(
      <WallyContextChip
        index={0}
        item={{ ...item }}
        label='Remove Rule 42'
        onRemove={() => undefined}
      />,
    );
    expect(screen.getByRole('button', { name: 'Remove Rule 42' })).toHaveAttribute(
      'data-analytics-id',
      'CHIP',
    );
  });
});

describe('parts follow the component API (ref, rest, className, data-testid cascade)', () => {
  it('WallySuggestions forwards ref, rest and className to its root and cascades data-testid', () => {
    const ref = createRef<HTMLDivElement>();
    rtlRender(
      <WallySuggestions
        ref={ref}
        data-testid='pills'
        data-analytics-id='ROOT'
        className='extra'
        items={[{ id: 's1', label: 'Why?' }]}
        placement='footer'
        label='Suggestions'
        onSelect={() => undefined}
      />,
    );
    const root = screen.getByTestId('pills');
    expect(ref.current).toBe(root);
    expect(root).toHaveAttribute('data-analytics-id', 'ROOT');
    expect(root).toHaveClass('extra');
    expect(screen.getByTestId('pills--suggestion-0').tagName).toBe('BUTTON');
  });

  it('WallyContextChip forwards ref, rest and className to the badge and cascades data-testid', () => {
    const ref = createRef<HTMLDivElement>();
    rtlRender(
      <WallyContextChip
        ref={ref}
        data-testid='chip'
        data-analytics-id='CHIP_ROOT'
        className='extra'
        index={0}
        item={{ id: 'c1', label: 'Rule 42' }}
        label='Remove Rule 42'
        onRemove={() => undefined}
      />,
    );
    const root = screen.getByTestId('chip');
    expect(ref.current).toBe(root);
    expect(root).toHaveAttribute('data-analytics-id', 'CHIP_ROOT');
    expect(root).toHaveClass('extra');
    expect(screen.getByTestId('chip--close').tagName).toBe('BUTTON');
  });

  it('WallyPermissionsMenu cascades data-testid and passes open / onOpenChange', () => {
    const onOpenChange = rs.fn();
    rtlRender(
      <WallyPermissionsMenu
        data-testid='perms'
        open
        onOpenChange={onOpenChange}
        items={[{ id: 'deny', title: 'deny', allowed: false }]}
        labels={DEFAULT_CHAT_LABELS}
        onChange={() => undefined}
      />,
    );
    expect(screen.getByTestId('perms--item-0')).toBeInTheDocument();
  });
});
