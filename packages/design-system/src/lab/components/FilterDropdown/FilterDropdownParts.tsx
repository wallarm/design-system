import {
  type ButtonHTMLAttributes,
  Children,
  type ComponentProps,
  type FC,
  type HTMLAttributes,
  isValidElement,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type Ref,
  useContext,
} from 'react';
import { select } from '@wallarm-org/behaviors';
import { useMergedRef, usePart, useSelectState } from '@wallarm-org/behaviors/react';
import { Button, type ButtonProps } from '../../../components/Button';
import {
  filterDropdownClearClassName,
  filterDropdownContentClassName,
  filterDropdownLabelVariants,
} from '../../../components/FilterDropdown/classes';
import { NumericBadge } from '../../../components/NumericBadge';
import { X } from '../../../icons';
import { filterPillRecipe, filterPillTriggerRecipe } from '../../../recipes';
import { cn } from '../../../utils/cn';
import { type TestableProps, TestIdProvider, useTestId } from '../../../utils/testId';
import {
  OverflowTooltip,
  OverflowTooltipContent,
  OverflowTooltipTrigger,
} from '../OverflowTooltip';
import type { SelectDataItem } from '../Select/collection';
import { SelectContent } from '../Select/SelectContent';
import { SelectEmptyState } from '../Select/SelectEmptyState';
import { SelectFooter, type SelectFooterProps } from '../Select/SelectFooter';
import { SelectGroup } from '../Select/SelectGroup';
import { SelectGroupLabel } from '../Select/SelectGroupLabel';
import { SelectHeader } from '../Select/SelectHeader';
import { SelectOption } from '../Select/SelectOption';
import { SelectOptionHint } from '../Select/SelectOptionHint';
import { SelectOptionIndicator } from '../Select/SelectOptionIndicator';
import { SelectOptionText } from '../Select/SelectOptionText';
import { SelectPositioner } from '../Select/SelectPositioner';
import { SelectSearchInput, type SelectSearchInputProps } from '../Select/SelectSearchInput';
import { SelectSeparator } from '../Select/SelectSeparator';
import { SelectArrow } from '../Select/SelectTriggerParts';
import {
  FilterDropdownAliasContext,
  SELECTED_PREFIX,
  useFilterDropdownContext,
} from './FilterDropdownContext';

// ---------------------------------------------------------------------------------------- Clear

export interface FilterDropdownClearProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    TestableProps {
  ref?: Ref<HTMLButtonElement>;
}

/**
 * The ✕ that clears a multi filter (DS). Renders only in multi mode while something is picked, and
 * hands focus back to the trigger before it disappears.
 */
export const FilterDropdownClear: FC<FilterDropdownClearProps> = ({
  ref,
  className,
  children,
  disabled,
  onClick,
  'aria-label': ariaLabel,
  'data-testid': testIdProp,
  ...props
}) => {
  const {
    multiple,
    value,
    label,
    clear,
    triggerRef,
    disabled: rootDisabled,
  } = useFilterDropdownContext();
  const testId = useTestId('clear', testIdProp);
  if (!multiple || value.length === 0) return null;
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (event.defaultPrevented) return;
    triggerRef.current?.focus();
    clear(event.nativeEvent);
  };
  return (
    <button
      type='button'
      {...props}
      ref={ref}
      data-slot='filter-dropdown-clear'
      data-testid={testId}
      aria-label={ariaLabel ?? `Clear ${label}`}
      disabled={rootDisabled || disabled}
      onClick={handleClick}
      className={cn(filterDropdownClearClassName, className)}
    >
      {children ?? <X size='md' />}
    </button>
  );
};
FilterDropdownClear.displayName = 'FilterDropdownClear';

// -------------------------------------------------------------------------------------- Trigger

export interface FilterDropdownTriggerProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'>,
    TestableProps {
  ref?: Ref<HTMLButtonElement>;
  /** Only a `<FilterDropdownClear />`, to replace the ✕ rendered in multi mode. */
  children?: ReactNode;
  /**
   * Single mode: a leading element for the picked item. Not called while unset or in multi mode.
   * A method signature, so a callback typed for your narrower item (as DS accepts) still fits.
   */
  renderIcon?(item: SelectDataItem): ReactNode;
}

const CLEAR_KEYS = new Set(['Backspace', 'Delete']);

interface TruncatedTextProps {
  text: string;
  emphasis: 'name' | 'value';
  className?: string;
}

// One line that ellipsises and shows the full text on hover; out of the test-id cascade (DS).
const TruncatedText: FC<TruncatedTextProps> = ({ text, emphasis, className }) => (
  <TestIdProvider value={undefined}>
    <OverflowTooltip>
      <OverflowTooltipTrigger>
        <span className={cn(filterDropdownLabelVariants({ emphasis }), className)}>{text}</span>
      </OverflowTooltipTrigger>
      <OverflowTooltipContent>{text}</OverflowTooltipContent>
    </OverflowTooltip>
  </TestIdProvider>
);

const Dot: FC = () => (
  <span aria-hidden className='shrink-0 text-xs text-text-tertiary'>
    •
  </span>
);

const isOpen = (state: { open: boolean }) => state.open;

/**
 * The 36px pill (`filterPillRecipe`), dashed while unset and solid once set, around the kernel
 * trigger (`filterPillTriggerRecipe`). Reads «All …» / the value in single mode and «Name»,
 * «Name • value» or «Name • N» in multi mode. In multi mode Backspace/Delete on the trigger clears.
 */
export const FilterDropdownTrigger: FC<FilterDropdownTriggerProps> = ({
  ref,
  className,
  children,
  renderIcon,
  onKeyDown,
  'aria-label': ariaLabel,
  'data-testid': testIdProp,
  ...props
}) => {
  const { label, allLabel, multiple, value, collection, clear, triggerRef, disabled } =
    useFilterDropdownContext();
  const controlTestId = useTestId('control');
  const testId = useTestId('trigger', testIdProp);
  const open = useSelectState(isOpen) ?? false;
  const mergedRef = useMergedRef(ref, triggerRef);

  const isSet = value.length > 0;
  const clearable = multiple && isSet;
  const labels = value.map(item => collection.stringify(item) || item);
  const customClear = Children.toArray(children).find(
    child => isValidElement(child) && child.type === FilterDropdownClear,
  );

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || !clearable || !CLEAR_KEYS.has(event.key)) return;
    event.preventDefault();
    clear(event.nativeEvent);
  };

  let content: ReactNode;
  let icon: ReactNode;
  let composedLabel = label;
  if (!multiple) {
    const item = isSet && renderIcon ? collection.find(value[0] ?? '') : undefined;
    if (item) icon = renderIcon?.(item);
    content = (
      <TruncatedText
        text={isSet ? (labels[0] ?? '') : allLabel}
        emphasis={isSet ? 'value' : 'name'}
      />
    );
    if (isSet) composedLabel = `${label}, ${labels[0]}`;
  } else if (!isSet) {
    content = <TruncatedText text={label} emphasis='name' />;
  } else if (value.length === 1) {
    content = (
      <>
        <TruncatedText text={label} emphasis='name' />
        <Dot />
        <TruncatedText text={labels[0] ?? ''} emphasis='value' className='min-w-24' />
      </>
    );
    composedLabel = `${label}, ${labels[0]}`;
  } else {
    content = (
      <>
        <TruncatedText text={label} emphasis='name' />
        <Dot />
        <span aria-hidden className='inline-flex shrink-0'>
          <NumericBadge type='secondary' color='neutral'>
            {value.length}
          </NumericBadge>
        </span>
      </>
    );
    composedLabel = `${label}, ${value.length} selected: ${labels.join(', ')}`;
  }

  // The kernel trigger under DS's `data-slot`.
  const button = usePart(
    select,
    'trigger',
    {},
    {
      ...props,
      ref: mergedRef,
      'data-testid': testId,
      'aria-label': ariaLabel ?? composedLabel,
      onKeyDown: handleKeyDown,
      className: cn(filterPillTriggerRecipe({ clearable }), className),
      children: (
        <>
          {icon}
          <span className='flex min-w-0 items-center gap-4 overflow-hidden'>{content}</span>
          {!clearable && <SelectArrow className='text-icon-primary' />}
        </>
      ),
    },
    'button',
    'filter-dropdown-trigger',
  );

  return (
    <div
      data-slot='filter-dropdown-control'
      data-testid={controlTestId}
      data-state={open ? 'open' : 'closed'}
      data-disabled={disabled ? '' : undefined}
      className={filterPillRecipe({ applied: isSet, clearable })}
    >
      {button}
      {customClear ?? <FilterDropdownClear />}
    </div>
  );
};
FilterDropdownTrigger.displayName = 'FilterDropdownTrigger';

// --------------------------------------------------------------------------------------- Search

export interface FilterDropdownSearchProps
  extends Omit<SelectSearchInputProps, 'value' | 'onValueChange' | 'onChange' | 'data-testid'>,
    TestableProps {
  /** Called after the query changes; the root owns the query itself. */
  onChange?: (query: string) => void;
}

const activeOf = (
  state: Parameters<Parameters<typeof useSelectState>[0]>[0],
  api: Parameters<Parameters<typeof useSelectState>[0]>[1],
) => ({ id: api.activeId(state), open: state.open, controls: api.contentId() });

/**
 * The search field pinned above the list, from `searchThreshold` items; it takes focus when the
 * menu opens, names the list (`aria-controls`) and its highlighted row (`aria-activedescendant`).
 */
export const FilterDropdownSearch: FC<FilterDropdownSearchProps> = ({
  onChange,
  'aria-label': ariaLabel,
  'data-testid': testIdProp,
  ...props
}) => {
  const { label, query, setQuery, isSearchable } = useFilterDropdownContext();
  const testId = useTestId('search', testIdProp);
  const active = useSelectState(activeOf);
  if (!isSearchable) return null;
  const handleChange = (next: string) => {
    setQuery(next);
    onChange?.(next);
  };
  return (
    <div data-slot='filter-dropdown-search' className='-mb-3'>
      <SelectSearchInput
        data-autofocus=''
        role='combobox'
        aria-autocomplete='list'
        aria-expanded={active?.open ?? false}
        aria-controls={active?.controls}
        aria-activedescendant={active?.id}
        {...props}
        aria-label={ariaLabel ?? `Search ${label}`}
        value={query}
        onValueChange={handleChange}
        data-testid={testId}
      />
    </div>
  );
};
FilterDropdownSearch.displayName = 'FilterDropdownSearch';

// --------------------------------------------------------------------------------------- Footer

/**
 * Enter and Space on the footer's Clear stay its own (DS); the kernel's content would pick the
 * highlighted row with them.
 */
const BUTTON_OWNED_KEYS = new Set(['Enter', ' ']);

export type FilterDropdownFooterClearProps = Omit<
  ButtonProps<'button'>,
  'variant' | 'color' | 'size' | 'as' | 'asChild'
> &
  TestableProps;

/** The «Clear» of the multi footer: keeps the menu open and moves focus back into it first. */
export const FilterDropdownFooterClear: FC<FilterDropdownFooterClearProps> = ({
  children,
  onClick,
  onKeyDown,
  'data-testid': testIdProp,
  ...props
}) => {
  const { clear, contentRef } = useFilterDropdownContext();
  const testId = useTestId('footer-clear', testIdProp);
  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(event);
    if (BUTTON_OWNED_KEYS.has(event.key)) event.stopPropagation();
  };
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (event.defaultPrevented) return;
    const content = contentRef.current;
    const search = content?.querySelector<HTMLElement>(
      '[data-slot="filter-dropdown-search"] input',
    );
    (search ?? content)?.focus({ preventScroll: true });
    clear(event.nativeEvent);
  };
  return (
    <Button
      {...props}
      data-slot='filter-dropdown-footer-clear'
      data-testid={testId}
      data-no-autofocus=''
      variant='ghost'
      color='neutral'
      size='small'
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      {children ?? 'Clear'}
    </Button>
  );
};
FilterDropdownFooterClear.displayName = 'FilterDropdownFooterClear';

export type FilterDropdownFooterProps = Omit<SelectFooterProps, 'variant' | 'data-testid'> &
  TestableProps;

/** Footer under the list: multi mode only, while something is picked; default `FooterClear`. */
export const FilterDropdownFooter: FC<FilterDropdownFooterProps> = ({
  children,
  'data-testid': testIdProp,
  ...props
}) => {
  const { multiple, value } = useFilterDropdownContext();
  const testId = useTestId('footer', testIdProp);
  if (!multiple || value.length === 0) return null;
  return (
    <SelectFooter
      {...props}
      variant='actions'
      data-slot='filter-dropdown-footer'
      data-testid={testId}
    >
      {children ?? <FilterDropdownFooterClear />}
    </SelectFooter>
  );
};
FilterDropdownFooter.displayName = 'FilterDropdownFooter';

// -------------------------------------------------------------------------------------- Content

export interface FilterDropdownContentProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>,
    TestableProps {
  ref?: Ref<HTMLDivElement>;
  children?: ReactNode;
}

/**
 * The menu panel: `FilterDropdownSearch` pinned above the scrolling list, `FilterDropdownFooter`
 * below it. Hugs its options up to 360px and at most 340px tall; keeps its width while searching.
 */
export const FilterDropdownContent: FC<FilterDropdownContentProps> = ({
  ref,
  className,
  style,
  children,
  'data-testid': testIdProp,
  ...props
}) => {
  const { isSearchable, isSearchActive, lockedWidth, contentRef } = useFilterDropdownContext();
  const testId = useTestId('content', testIdProp);
  const listTestId = useTestId('list');
  const baseTestId = useTestId();
  const mergedRef = useMergedRef(ref, contentRef);
  const header: ReactNode[] = [];
  const footer: ReactNode[] = [];
  const body: ReactNode[] = [];
  Children.forEach(children, child => {
    if (isValidElement(child) && child.type === FilterDropdownSearch) header.push(child);
    else if (isValidElement(child) && child.type === FilterDropdownFooter) footer.push(child);
    else body.push(child);
  });
  const width = isSearchActive && lockedWidth ? lockedWidth : undefined;
  return (
    <SelectPositioner
      className={cn(filterDropdownContentClassName, className)}
      contentProps={{
        ...props,
        ref: mergedRef,
        style: width === undefined ? style : { ...style, width },
        'data-slot': 'filter-dropdown-content',
        'data-testid': testId,
      }}
    >
      {isSearchable && header.length > 0 && <SelectHeader>{header}</SelectHeader>}
      <SelectContent data-testid={listTestId} tabIndex={-1} data-no-autofocus=''>
        <TestIdProvider value={baseTestId}>{body}</TestIdProvider>
      </SelectContent>
      {footer}
    </SelectPositioner>
  );
};
FilterDropdownContent.displayName = 'FilterDropdownContent';

// -------------------------------------------------------------------------------------- Options

export interface FilterDropdownOptionProps<T extends SelectDataItem = SelectDataItem>
  extends Omit<ComponentProps<typeof SelectOption>, 'item' | 'children'> {
  item: T;
  /** Secondary text at the right end of the row, such as a count. */
  hint?: ReactNode;
  /** Leading element before the text, such as an agent's 16 px `AgentGlyph`. */
  icon?: ReactNode;
  /** Row text. Defaults to the item's label from the collection. */
  children?: ReactNode;
}

/**
 * One value of the filter. Inside `FilterDropdownSelected` it is the kernel alias row of its item:
 * it checks and toggles the item, never a value of its own.
 */
export const FilterDropdownOption = <T extends SelectDataItem>({
  item,
  hint,
  icon,
  children,
  'data-testid': testIdProp,
  ...props
}: FilterDropdownOptionProps<T>) => {
  const { collection } = useFilterDropdownContext();
  const alias = useContext(FilterDropdownAliasContext);
  const isCopy = alias === `${SELECTED_PREFIX}${item.value}`;
  const copyTestId = useTestId('selected-option');
  const text = <SelectOptionText>{children ?? collection.stringify(item.value)}</SelectOptionText>;
  return (
    <SelectOption
      {...props}
      item={isCopy ? { ...item, value: alias } : item}
      data-testid={testIdProp ?? (isCopy ? copyTestId : undefined)}
    >
      {icon === undefined || icon === null ? (
        text
      ) : (
        <span className='flex min-w-0 items-center gap-8'>
          {icon}
          {text}
        </span>
      )}
      {hint !== undefined && hint !== null && <SelectOptionHint>{hint}</SelectOptionHint>}
      <SelectOptionIndicator />
    </SelectOption>
  );
};
FilterDropdownOption.displayName = 'FilterDropdownOption';

export interface FilterDropdownAllOptionProps
  extends Omit<ComponentProps<typeof SelectOption>, 'item' | 'children'> {
  /** Default: the root's `allLabel`. */
  children?: ReactNode;
}

/**
 * The «All …» row of single mode: the kernel's sentinel row (`clears`), checked while the filter
 * is unset; picking it resets the filter to `[]`. Hidden in multi mode and while a query is active.
 */
export const FilterDropdownAllOption: FC<FilterDropdownAllOptionProps> = ({
  children,
  'data-testid': testIdProp,
  ...props
}) => {
  const { showAll, allItem, allLabel } = useFilterDropdownContext();
  const testId = useTestId('all-option', testIdProp);
  if (!showAll) return null;
  return (
    <SelectOption {...props} item={allItem} data-testid={testId}>
      <SelectOptionText>{children ?? allLabel}</SelectOptionText>
      <SelectOptionIndicator />
    </SelectOption>
  );
};
FilterDropdownAllOption.displayName = 'FilterDropdownAllOption';

export interface FilterDropdownSelectedProps<T extends SelectDataItem = SelectDataItem>
  extends Omit<ComponentProps<typeof SelectGroup>, 'children'> {
  /** Default 'Selected'. */
  label?: ReactNode;
  /** Renders one row; return the same `FilterDropdownOption` as in the list. */
  children?: (item: T) => ReactNode;
}

/**
 * Multi mode: the values picked when the menu opened, repeated on top of the list as kernel alias
 * rows. A snapshot: rows don't come and go while the menu is open; unticking a copy unticks the
 * original.
 */
export const FilterDropdownSelected = <T extends SelectDataItem>({
  label = 'Selected',
  children,
  'data-testid': testIdProp,
  ...props
}: FilterDropdownSelectedProps<T>) => {
  const { showSelected, selectedItems } = useFilterDropdownContext();
  const testId = useTestId('selected', testIdProp);
  if (!showSelected) return null;
  return (
    <>
      <SelectGroup {...props} data-testid={testId}>
        <SelectGroupLabel>{label}</SelectGroupLabel>
        {selectedItems.map(item => (
          <FilterDropdownAliasContext key={item.value} value={`${SELECTED_PREFIX}${item.value}`}>
            {children ? children(item as T) : <FilterDropdownOption item={item} />}
          </FilterDropdownAliasContext>
        ))}
      </SelectGroup>
      <SelectSeparator />
    </>
  );
};
FilterDropdownSelected.displayName = 'FilterDropdownSelected';

export interface FilterDropdownEmptyProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>,
    TestableProps {
  ref?: Ref<HTMLDivElement>;
  /** Default 'Nothing matches'. */
  children?: ReactNode;
}

/** Shown in place of the options when the query matches none of them. */
export const FilterDropdownEmpty: FC<FilterDropdownEmptyProps> = ({
  ref,
  children,
  'data-testid': testIdProp,
  ...props
}) => {
  const { filteredCollection } = useFilterDropdownContext();
  const testId = useTestId('empty', testIdProp);
  if (filteredCollection.size > 0) return null;
  return (
    <div {...props} ref={ref} data-slot='filter-dropdown-empty' data-testid={testId}>
      <SelectEmptyState className='w-full max-w-240' description={children ?? 'Nothing matches'} />
    </div>
  );
};
FilterDropdownEmpty.displayName = 'FilterDropdownEmpty';

export type FilterDropdownGroupProps = ComponentProps<typeof SelectGroup>;

/** A labelled run of options. Render one per entry of `useFilterDropdown().groups`. */
export const FilterDropdownGroup: FC<FilterDropdownGroupProps> = props => (
  <SelectGroup {...props} />
);
FilterDropdownGroup.displayName = 'FilterDropdownGroup';

export type FilterDropdownGroupLabelProps = ComponentProps<typeof SelectGroupLabel>;

export const FilterDropdownGroupLabel: FC<FilterDropdownGroupLabelProps> = props => (
  <SelectGroupLabel {...props} />
);
FilterDropdownGroupLabel.displayName = 'FilterDropdownGroupLabel';
