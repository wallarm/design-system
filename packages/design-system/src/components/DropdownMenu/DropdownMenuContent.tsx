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
import { TestIdProvider, useTestId } from '../../utils/testId';
import {
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaCorner,
  ScrollAreaScrollbar,
  ScrollAreaViewport,
} from '../ScrollArea';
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
  // ScrollArea wraps menu items in its own TestIdProvider (value scoped to ScrollArea's
  // own data-testid prop, which is unset here) — that blocks DropdownMenu's cascade
  // from reaching menu items. Re-establish the cascade explicitly for the children.
  const cascadeBase = useTestId();
  const childArray = Children.toArray(children);
  // The search input renders ABOVE the ScrollArea (pinned, unclipped). Match it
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
      <Menu.Positioner>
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
          <TestIdProvider value={undefined}>
            <ScrollArea className={cn('flex flex-col min-h-0')} style={{ position: 'static' }}>
              {/* data-no-autofocus: on open zag focuses the first tabbable in the content. The
                  viewport is tabbable (tabindex=0) until ScrollArea measures no overflow and drops
                  it — the browser then blurs it to <body> and keyboard nav dies. Skip it so the
                  content itself (or a DropdownMenuInput) gets focus. */}
              <ScrollAreaViewport data-no-autofocus=''>
                {/* !min-w-0 overrides Ark UI inline min-width:fit-content that causes horizontal scroll expansion with long content */}
                <ScrollAreaContent className={cn('flex flex-col gap-1 !min-w-0')}>
                  <TestIdProvider value={cascadeBase}>{menuChildren}</TestIdProvider>
                </ScrollAreaContent>
              </ScrollAreaViewport>
              <ScrollAreaScrollbar />
              <ScrollAreaCorner />
            </ScrollArea>
          </TestIdProvider>
          {footerChildren}
        </Menu.Content>
      </Menu.Positioner>
    </Portal>
  );
};

DropdownMenuContent.displayName = 'DropdownMenuContent';
