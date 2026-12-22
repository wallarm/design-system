import { usePopoverState } from '@wallarm-org/behaviors/react';

export interface PopoverOpenState {
  open: boolean;
  /** Closes it as a close button does: `onOpenChange(false, { reason: 'close-press' })`. */
  close: (event?: Event) => void;
}

/**
 * The enclosing popover's open state, for a part built inside it (DS: Ark `usePopoverContext()`'s
 * `open` / `setOpen(false)`). Outside a Popover: closed, and `close` does nothing.
 */
export const usePopoverOpen = (): PopoverOpenState => {
  const open = usePopoverState(state => state.open) ?? false;
  const api = usePopoverState((_state, api) => api);
  return { open, close: event => api?.setOpen(false, 'close-press', event) };
};
