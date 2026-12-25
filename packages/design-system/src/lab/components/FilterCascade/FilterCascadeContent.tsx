import {
  type ButtonHTMLAttributes,
  Children,
  type FC,
  type HTMLAttributes,
  isValidElement,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type Ref,
  useLayoutEffect,
  useRef,
} from 'react';

import { select } from '@wallarm-org/behaviors';
import {
  LayerParentContext,
  Portal,
  SelectPositioner,
  useLayerParent,
  usePart,
  useSelectState,
} from '@wallarm-org/behaviors/react';

import {
  dropdownMenuItemIndicatorClassName,
  dropdownMenuItemVariants,
} from '../../../components/DropdownMenu/classes';
import {
  filterCascadeCheckboxItemClassNames,
  filterCascadePositionerClassNames,
  filterCascadeSectionClassNames,
} from '../../../components/FilterCascade/classes';
import { Check } from '../../../icons';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { contentClassNames } from '../DropdownMenu/classes';
import { usePortalContainer } from '../Popover/usePortalContainer';
import { alignPanels } from '../Select/alignPanels';
import { SelectSearchInput, type SelectSearchInputProps } from '../Select/SelectSearchInput';
import { PanelSlotsContext, useFilterCascadeContext } from './FilterCascadeContext';
import { FilterCascadeLevels } from './FilterCascadeLevel';

// --------------------------------------------------------------------------------------- Search

export interface FilterCascadeSearchProps
  extends
    Omit<SelectSearchInputProps, 'value' | 'onValueChange' | 'onChange' | 'data-testid'>,
    TestableProps {
  /** Called after the query changes; the root owns the query itself. */
  onChange?: (query: string) => void;
}

/**
 * The search field pinned above the levels. Narrows the levels by label; renders only once the
 * top level reaches `searchThreshold` items, and takes focus when the menu opens; ↓ hands the list
 * the focus. Attributes land on the `<input>`.
 */
export const FilterCascadeSearch: FC<FilterCascadeSearchProps> = ({
  onChange,
  onKeyDown,
  'aria-label': ariaLabel,
  'data-testid': testIdProp,
  ...props
}) => {
  const { label, query, setQuery, isSearchable } = useFilterCascadeContext();
  const testId = useTestId('search', testIdProp);
  const selectApi = useSelectState(kernelApi);
  if (!isSearchable) return null;
  const handleChange = (next: string) => {
    setQuery(next);
    onChange?.(next);
  };
  // The kernel then highlights the first row as the key goes on to the content. Always the first,
  // as DS: a keyboard open has highlighted it already, and the key would move on to the second.
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.key !== 'ArrowDown') return;
    selectApi?.highlight(null);
    // The list, by id: it sits beside the field, not around it.
    const own = event.currentTarget.ownerDocument;
    if (selectApi) own.getElementById(selectApi.contentId())?.focus({ preventScroll: true });
  };
  return (
    // Figma: the field is the panel's first row, 4px above the options.
    <div data-slot='filter-cascade-search' className='pb-4'>
      <SelectSearchInput
        data-autofocus=''
        {...props}
        onKeyDown={handleKeyDown}
        aria-label={ariaLabel ?? `Search ${label}`}
        value={query}
        onValueChange={handleChange}
        data-testid={testId}
      />
    </div>
  );
};

FilterCascadeSearch.displayName = 'FilterCascadeSearch';

// -------------------------------------------------------------------------------------- Section

export interface FilterCascadeSectionProps extends HTMLAttributes<HTMLDivElement>, TestableProps {
  ref?: Ref<HTMLDivElement>;
}

/**
 * Rows at the bottom of the top-level panel that are not part of the path — «Show organization
 * policies» — under a divider.
 */
export const FilterCascadeSection: FC<FilterCascadeSectionProps> = ({
  className,
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('section', testIdProp);
  return (
    <div
      role='group'
      {...props}
      data-slot='filter-cascade-section'
      data-testid={testId}
      className={cn(filterCascadeSectionClassNames, className)}
    />
  );
};

FilterCascadeSection.displayName = 'FilterCascadeSection';

export interface FilterCascadeCheckboxItemProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange'>, TestableProps {
  ref?: Ref<HTMLButtonElement>;
  checked: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** Before the label, in the options' 16px icon slot — a status dot. */
  icon?: ReactNode;
}

/** A toggle row in a `FilterCascadeSection`. The menu stays open; ✓ at the end when on. */
export const FilterCascadeCheckboxItem: FC<FilterCascadeCheckboxItemProps> = ({
  checked,
  onCheckedChange,
  onClick,
  onKeyDown,
  icon,
  className,
  children,
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('checkbox-item', testIdProp);
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (!event.defaultPrevented) onCheckedChange?.(!checked);
  };
  // Enter and Space toggle this row; they must not reach the cascade, which would pick the
  // highlighted option.
  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(event);
    if (event.key === 'Enter' || event.key === ' ') event.stopPropagation();
  };
  return (
    <button
      type='button'
      role='menuitemcheckbox'
      aria-checked={checked}
      {...props}
      data-slot='filter-cascade-checkbox-item'
      data-testid={testId}
      data-state={checked ? 'checked' : 'unchecked'}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className={cn(
        dropdownMenuItemVariants({ variant: 'default' }),
        filterCascadeCheckboxItemClassNames,
        className,
      )}
    >
      {icon && <span className='flex h-20 w-16 shrink-0 items-center justify-center'>{icon}</span>}
      <span className='min-w-0 flex-1 truncate'>{children}</span>
      <span
        className={cn(
          dropdownMenuItemIndicatorClassName,
          'transition-opacity duration-fade ease-out',
          !checked && 'opacity-0',
        )}
      >
        <Check />
      </span>
    </button>
  );
};

FilterCascadeCheckboxItem.displayName = 'FilterCascadeCheckboxItem';

// -------------------------------------------------------------------------------------- Content

export interface FilterCascadeContentProps extends HTMLAttributes<HTMLDivElement>, TestableProps {
  ref?: Ref<HTMLDivElement>;
  /**
   * `FilterCascadeSearch` goes on top of the top-level panel and `FilterCascadeSection`s at its
   * bottom; everything else is the row of levels. With no levels given, `FilterCascadeLevels`.
   */
  children?: ReactNode;
}

const isPart = (child: ReactNode, part: FC<never>) => isValidElement(child) && child.type === part;
const PANELS = ':scope > [data-slot=filter-cascade-level]';
const kernelApi = (
  _state: unknown,
  api: { highlight(value: string | null): void; contentId(): string },
) => api;
const ownLayer = (_state: unknown, api: { layer: ReturnType<typeof useLayerParent> }) => api.layer;

/**
 * The menu (the kernel's listbox): the levels' panels side by side. The top one opens under the
 * trigger; each next one is moved down so its first row lines up with the option that opened it,
 * kept inside the window, also as a panel scrolls (DS only after a render).
 */
export const FilterCascadeContent: FC<FilterCascadeContentProps> = ({
  className,
  children,
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('content', testIdProp);
  const container = usePortalContainer();
  const rowRef = useRef<HTMLDivElement>(null);
  // As the behaviors `SelectContent`: a popup opened inside nests in this one's layer.
  const parentLayer = useLayerParent();
  const layer = useSelectState(ownLayer);

  useLayoutEffect(() => alignPanels(rowRef.current, PANELS));
  useLayoutEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const onScroll = () => alignPanels(row, PANELS);
    // Scroll doesn't bubble: the capture phase hears every panel's.
    row.addEventListener('scroll', onScroll, { capture: true, passive: true });
    return () => row.removeEventListener('scroll', onScroll, { capture: true });
  }, []);

  const header: ReactNode[] = [];
  const footer: ReactNode[] = [];
  const body: ReactNode[] = [];
  Children.forEach(children, child => {
    if (isPart(child, FilterCascadeSearch)) header.push(child);
    else if (isPart(child, FilterCascadeSection)) footer.push(child);
    else body.push(child);
  });

  // The kernel's listbox under DS's data-slot.
  const content = usePart(
    select,
    'content',
    { parentLayer },
    {
      ...props,
      'data-testid': testId,
      // The `DropdownMenu` layer and motion; the panels carry the surface themselves.
      className: cn(
        contentClassNames,
        filterCascadePositionerClassNames,
        'origin-(--transform-origin)',
        className,
      ),
      children: (
        <PanelSlotsContext value={{ header, footer }}>
          <div ref={rowRef} className='flex items-start'>
            {body.length > 0 ? body : <FilterCascadeLevels />}
          </div>
        </PanelSlotsContext>
      ),
    },
    'div',
    'filter-cascade-content',
  );

  if (container === undefined) return null;
  return (
    <Portal container={container}>
      <SelectPositioner className='outline-none'>
        <LayerParentContext value={layer ?? parentLayer}>{content}</LayerParentContext>
      </SelectPositioner>
    </Portal>
  );
};

FilterCascadeContent.displayName = 'FilterCascadeContent';
