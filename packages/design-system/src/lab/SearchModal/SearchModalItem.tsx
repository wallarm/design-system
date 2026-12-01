import { type ComponentPropsWithRef, type MouseEvent, type ReactElement, useId } from 'react';
import { searchModalItemVariants } from '../../components/SearchModal/classes';
import { cn } from '../../utils/cn';
import { type TestableProps, useTestId } from '../../utils/testId';
import { commandParts, dialogParts } from './parts';

export type SearchModalItemSelectDetails = { event: Event };

export interface SearchModalItemProps
  extends Omit<ComponentPropsWithRef<'button'>, 'onSelect'>,
    TestableProps {
  /** Render as the child element (an `<a>` link). */
  asChild?: boolean;
  /** Skipped by the arrows and the pointer; a press does nothing (a link does not navigate). */
  disabled?: boolean;
  /** Default true: a press closes the modal (`item-press`). */
  closeOnSelect?: boolean;
  /** The item's key (default: its own id); not a DOM attribute. */
  value?: string;
  /** After the consumer `onClick`, on a press or Enter. */
  onSelect?: (details: SearchModalItemSelectDetails) => void;
}

/**
 * A `role="option"` row (`tabIndex=-1`: focus stays in the input, S2). Enter `.click()`s the
 * highlighted row, so a link navigates and the consumer `onClick` runs, then `onSelect`, then the
 * close.
 */
export function SearchModalItem({
  children,
  onSelect,
  disabled = false,
  asChild = false,
  closeOnSelect = true,
  className,
  onClick,
  value,
  'data-testid': testIdProp,
  ...props
}: SearchModalItemProps): ReactElement {
  const testId = useTestId('item', testIdProp);
  const own = useId();
  const key = value ?? own;
  const active = commandParts.useRoot(state => state.highlighted === key) ?? false;
  const dialog = dialogParts.useRoot((_state, api) => api);

  // A disabled press runs nothing; the kernel prevents its default after this (SM-B8).
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (disabled) return;
    onClick?.(event);
    onSelect?.({ event: event.nativeEvent });
    if (closeOnSelect) dialog?.setOpen(false, 'item-press', event.nativeEvent);
  };

  return (
    <commandParts.Item
      {...props}
      value={key}
      disabled={disabled}
      asChild={asChild}
      type={asChild ? undefined : 'button'}
      data-testid={testId}
      className={cn(searchModalItemVariants({ active, disabled }), className)}
      onClick={handleClick}
    >
      {children}
    </commandParts.Item>
  );
}

SearchModalItem.displayName = 'SearchModalItem';
