import {
  Children,
  type FC,
  type HTMLAttributes,
  isValidElement,
  type ReactNode,
  type Ref,
} from 'react';

import { Menu } from '@ark-ui/react/menu';

import { Portal } from '../../lib/portal/Portal';
import { cn } from '../../utils/cn';
import { useLayerZIndexRef } from '../../utils/syncLayerZIndex';
import { useTestId } from '../../utils/testId';
import { dropdownMenuClassNames } from './classes';
import { DropdownMenuFooter } from './DropdownMenuFooter';
import { DropdownMenuInput } from './DropdownMenuInput';

interface DropdownMenuContentProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  ref?: Ref<HTMLDivElement>;
}

export const DropdownMenuContent: FC<DropdownMenuContentProps> = ({
  className,
  children,
  ref,
  ...props
}) => {
  const testId = useTestId('content');
  const contentRef = useLayerZIndexRef(ref);
  const childArray = Children.toArray(children);
  // The search input renders ABOVE the scroller (pinned, unclipped). Match it
  // by identity OR by a `dropdownMenuSlot: 'input'` tag, so a wrapper that
  // re-exports the input (e.g. TableSettingsMenuSearch) is lifted out too —
  // otherwise it lands inside the scroll viewport and its border is clipped.
  const isInputChild = (child: ReactNode): boolean => {
    if (!isValidElement(child)) return false;
    if (child.type === DropdownMenuInput) return true;
    return (
      typeof child.type === 'function' &&
      (child.type as { dropdownMenuSlot?: string }).dropdownMenuSlot === 'input'
    );
  };
  const inputChildren = childArray.filter(isInputChild);
  const footerChildren = childArray.filter(
    child => isValidElement(child) && child.type === DropdownMenuFooter,
  );
  const menuChildren = childArray.filter(
    child => !isInputChild(child) && !(isValidElement(child) && child.type === DropdownMenuFooter),
  );

  return (
    <Portal>
      {/* The positioner holds the viewport cap, so a `max-h-*` on the content can only lower it. */}
      <Menu.Positioner className='flex max-h-(--available-height) flex-col'>
        <Menu.Content
          ref={contentRef}
          data-testid={testId}
          className={cn(
            dropdownMenuClassNames,
            'max-h-(--available-height)',
            'origin-(--transform-origin)',
            className,
          )}
          {...props}
        >
          {inputChildren}
          <div
            data-slot='dropdown-menu-list'
            data-testid={useTestId('list')}
            tabIndex={-1}
            className={cn(
              // The list bleeds through the popup's padding, so the fade runs to the frame.
              '-mx-8 px-8 first:-mt-8 first:pt-8 last:-mb-8 last:pb-8',
              'scrollbar-none flex min-h-0 scroll-fade flex-col gap-1 overflow-y-auto overscroll-contain *:shrink-0 has-[[data-slot=dropdown-menu-label][data-sticky]]:scroll-fade-t-0',
            )}
          >
            {menuChildren}
          </div>
          {footerChildren}
        </Menu.Content>
      </Menu.Positioner>
    </Portal>
  );
};

DropdownMenuContent.displayName = 'DropdownMenuContent';
