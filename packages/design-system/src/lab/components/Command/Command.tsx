import { type FC, type ReactNode, useEffect, useLayoutEffect, useRef } from 'react';

import {
  bindShortcut,
  type ChangeDetails,
  type CommandReason,
  type DialogReason,
  matchesKey,
} from '@wallarm-org/behaviors';

import { type TestableProps, TestIdProvider } from '../../../utils/testId';
import { commandParts, dialogParts } from './parts';

/**
 * The DS reasons (`trigger-press`, `shortcut`, `escape-key`, `outside-press`, `close-press`,
 * `item-press`, `parent-close`) plus the dialog's own: `back` (Android), `focus-out` and
 * `imperative` (an agent action or `setOpen`) reach `onOpenChange` too.
 */
export type CommandOpenChangeReason = DialogReason;
export type CommandOpenChangeDetails = ChangeDetails<CommandOpenChangeReason>;
/** The DS reasons plus `item-press`, which a `setQuery` of yours may send. */
export type CommandQueryChangeReason = CommandReason;
export type CommandQueryChangeDetails = ChangeDetails<CommandQueryChangeReason>;

export interface CommandProps extends TestableProps {
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  /**
   * Called before the change; `details.cancel()` keeps it open (or closed). `shortcut` is
   * Cmd/Ctrl+K; `parent-close` comes when the lab Drawer or Dialog it is rendered in closes.
   */
  onOpenChange?: (open: boolean, details: CommandOpenChangeDetails) => void;
  query?: string;
  defaultQuery?: string;
  /**
   * Called before the change; `details.cancel()` keeps the query. `imperative` is the reset on
   * each open (to `defaultQuery ?? ''`, or `''` for a controlled query).
   */
  onQueryChange?: (query: string, details: CommandQueryChangeDetails) => void;
  /** Default true: the first enabled row is highlighted whenever the list or the query changes. */
  autoHighlight?: boolean;
}

// DS: Meta or Ctrl + K on every platform, Shift and Alt not checked; the physical K on another
// layout or with Caps Lock too (SM-B5).
const isHotkey = (event: KeyboardEvent) =>
  (event.metaKey || event.ctrlKey) && matchesKey(event, 'k');

/** The hotkey and the query reset on open, inside both roots. Renders nothing. */
function Behavior({ query, defaultQuery }: { query?: string; defaultQuery?: string }) {
  const dialog = dialogParts.useRoot((_state, api) => api);
  const command = commandParts.useRoot((_state, api) => api);
  const open = dialogParts.useRoot(state => state.open) ?? false;
  const target = query === undefined ? (defaultQuery ?? '') : '';

  // Toggles uncontrolled state too (SM-B6); skips a repeat (SM-B10), a press another listener
  // already handled and IME composition (SM-B14).
  useEffect(() => {
    if (!dialog) return;
    return bindShortcut(document, isHotkey, event => {
      dialog.setOpen(!dialog.isOpen(), 'shortcut', event);
    });
  }, [dialog]);

  // Each open starts from an empty (or the default) query, through `onQueryChange` so a mirrored
  // filter resets with it (SM-B4). Before paint; not on the first mount.
  const seen = useRef(open);
  useLayoutEffect(() => {
    const opened = open && !seen.current;
    seen.current = open;
    if (opened) command?.setQuery(target, 'imperative');
  }, [open, command, target]);

  return null;
}

const silent = () => null;

/**
 * A command palette on the behaviors `dialog` and `command` primitives, styled as
 * `components/Command`. Renders a `display: contents` div (D6).
 */
export const Command: FC<CommandProps> = ({
  children,
  open,
  defaultOpen,
  onOpenChange,
  query,
  defaultQuery,
  onQueryChange,
  autoHighlight,
  'data-testid': testId,
}) => (
  <TestIdProvider value={testId}>
    <div data-slot='command' data-testid={testId} className='contents'>
      <dialogParts.Root
        open={open}
        defaultOpen={defaultOpen}
        // The kernel objects as they are (a copy would break `cancel()`).
        onOpenChange={onOpenChange}
        // DS (Ark) parity: an outside press closes at pointerdown, not once released.
        outsidePress='pointerdown'
      >
        <commandParts.Root
          query={query}
          defaultQuery={defaultQuery}
          onQueryChange={onQueryChange}
          autoHighlight={autoHighlight}
          // DS parity: components/Command says no result counts (UI SDK's default does).
          announcement={silent}
        >
          <Behavior query={query} defaultQuery={defaultQuery} />
          {children}
        </commandParts.Root>
      </dialogParts.Root>
    </div>
  </TestIdProvider>
);

Command.displayName = 'Command';
