import {
  Children,
  type ComponentPropsWithRef,
  type FC,
  isValidElement,
  type ReactNode,
} from 'react';

import {
  Portal,
  SelectPositioner as PositionerPart,
  SelectContent,
} from '@wallarm-org/behaviors/react';

import { filterCascadePositionerClassNames } from '../../../components/FilterCascade/classes';
import { cn } from '../../../utils/cn';
import { contentClassNames } from '../DropdownMenu/classes';
import { usePortalContainer } from '../Popover/usePortalContainer';

export interface SelectPositionerProps extends Omit<
  ComponentPropsWithRef<'div'>,
  'id' | 'children'
> {
  children?: ReactNode;
  /**
   * Props for the content element (the popup panel around the listbox): a ref, an inline
   * measurement such as a locked width, or `data-*` attributes. `className` on the positioner
   * itself lands on the content, and overrides its default sizes
   * (`min-w-[max(240px,var(--reference-width))] max-w-320 max-h-(--available-height)`) through tailwind-merge.
   */
  contentProps?: Omit<ComponentPropsWithRef<'div'>, 'className' | 'children' | 'id'> & {
    [dataAttribute: `data-${string}`]: string | undefined;
  };
}

/** The popup: the panel around the listbox, in a positioner, portaled to the body or the DS portal container. */
export const SelectPositioner: FC<SelectPositionerProps> = ({
  className,
  children,
  contentProps,
  ...props
}) => {
  const container = usePortalContainer();
  // By name, not identity, so a plain Select leaves SelectLevels out of its bundle.
  const hasLevels = Children.toArray(children).some(
    child =>
      isValidElement(child) &&
      typeof child.type !== 'string' &&
      'displayName' in child.type &&
      child.type.displayName === 'SelectLevels',
  );
  if (container === undefined) return null;

  return (
    <Portal container={container}>
      <PositionerPart {...props} className='outline-none'>
        {/* The popup; the listbox is the kernel's List inside it, named by a Field's label too. */}
        <SelectContent
          {...contentProps}
          className={cn(
            // dropdownMenuClassNames minus its viewport token; SelectContent's viewport has it.
            contentClassNames,
            'flex flex-col',
            'h-full',
            // At least as wide as the trigger, and never under the DS's 240px.
            'min-w-[max(240px,var(--reference-width))]',
            'max-w-320',
            'max-h-(--available-height)',
            'p-0',
            'origin-(--transform-origin)',
            // SelectLevels' panels carry the surface (FilterCascadeContent's overrides), and drop
            // the flat list's widths.
            hasLevels && cn(filterCascadePositionerClassNames, 'max-w-[none] min-w-0'),
            className,
          )}
        >
          {children}
        </SelectContent>
      </PositionerPart>
    </Portal>
  );
};

SelectPositioner.displayName = 'SelectPositioner';
