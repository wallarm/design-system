import {
  type ButtonHTMLAttributes,
  type FC,
  type MouseEvent,
  type ReactNode,
  type Ref,
  useState,
} from 'react';

import { useComposedRefs } from '@radix-ui/react-compose-refs';
import { Slot } from '@radix-ui/react-slot';

import { cn } from '../../utils/cn';
import { useTestId } from '../../utils/testId';
import { commandItemVariants } from './classes';
import { useCommandContext } from './CommandContext';

export interface CommandItemProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  ref?: Ref<HTMLButtonElement>;
  children: ReactNode;
  /** Called when the item is selected (Enter key or click) */
  onSelect?: () => void;
  /** Whether this item is disabled */
  disabled?: boolean;
  /** Render as child element (e.g. for <a> links) */
  asChild?: boolean;
  /** Whether selecting this item closes the modal (default: true) */
  closeOnSelect?: boolean;
}

export const CommandItem: FC<CommandItemProps> = ({
  ref,
  children,
  onSelect,
  disabled = false,
  asChild = false,
  closeOnSelect = true,
  className,
  onClick,
  onMouseEnter,
  ...props
}) => {
  const testId = useTestId('item');
  const { activeIndex, setActiveIndex, close, items } = useCommandContext();
  const [node, setNode] = useState<HTMLElement | null>(null);
  const composedRef = useComposedRefs(setNode, ref);
  const ownIndex = node ? items.indexOf(node) : -1;
  const active = ownIndex >= 0 && ownIndex === activeIndex;

  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    if (disabled) return;
    onClick?.(e);
    onSelect?.();
    if (closeOnSelect) close();
  };

  const handleMouseEnter = (e: MouseEvent<HTMLButtonElement>) => {
    onMouseEnter?.(e);
    if (ownIndex >= 0) setActiveIndex(ownIndex);
  };

  const Comp = asChild ? Slot : 'button';

  return (
    <Comp
      {...props}
      ref={composedRef}
      type={asChild ? undefined : 'button'}
      data-slot='command-item'
      data-testid={testId}
      data-search-item=''
      role='option'
      aria-selected={active}
      disabled={disabled}
      className={cn(commandItemVariants({ active, disabled }), className)}
      onClick={handleClick}
      onMouseEnter={handleMouseEnter}
    >
      {children}
    </Comp>
  );
};

CommandItem.displayName = 'CommandItem';
