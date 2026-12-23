import { type FC, type HTMLAttributes, type ReactNode, type Ref, useLayoutEffect } from 'react';

import { cn } from '../../utils/cn';
import { mergeRefs } from '../../utils/mergeRefs';
import { useTestId } from '../../utils/testId';
import { commandBodyVariants } from './classes';
import { useCommandContext } from './CommandContext';

export interface CommandBodyProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
  children: ReactNode;
}

export const CommandBody: FC<CommandBodyProps> = ({ ref, children, className, ...props }) => {
  const testId = useTestId('body');
  const { listRef, getItems, setItems } = useCommandContext();

  // Item indexes come from the DOM order of the whole list, so items in a
  // memoized group still learn when results above them appear or go.
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const update = () => setItems(getItems());
    update();
    const observer = new MutationObserver(update);
    observer.observe(list, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['disabled'],
    });
    return () => observer.disconnect();
  }, [listRef, getItems, setItems]);

  return (
    <div
      {...props}
      ref={mergeRefs(listRef, ref)}
      data-slot='command-body'
      data-testid={testId}
      role='listbox'
      className={cn(commandBodyVariants(), className)}
    >
      {children}
    </div>
  );
};

CommandBody.displayName = 'CommandBody';
