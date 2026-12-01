import {
  type ComponentPropsWithRef,
  cloneElement,
  isValidElement,
  type MouseEvent,
  type MouseEventHandler,
  type ReactElement,
  useId,
} from 'react';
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

  // `asChild`: the child's own onClick runs here, first, so its preventDefault (a hand-rolled SPA
  // link) does not skip the select and close, as with DS's Radix Slot. The kernel Slot would skip
  // every slot handler once the child prevents the event.
  const child =
    asChild && isValidElement<{ onClick?: MouseEventHandler<HTMLButtonElement> }>(children)
      ? children
      : undefined;
  const childClick = child?.props.onClick;
  const content = child && childClick ? cloneElement(child, { onClick: undefined }) : children;

  // A disabled press runs nothing more; the kernel prevents its default after this (SM-B8).
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    childClick?.(event);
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
      {content}
    </commandParts.Item>
  );
}

SearchModalItem.displayName = 'SearchModalItem';
