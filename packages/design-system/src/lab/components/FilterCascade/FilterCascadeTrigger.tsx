import {
  type ButtonHTMLAttributes,
  Children,
  type FC,
  Fragment,
  isValidElement,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from 'react';
import { flushSync } from 'react-dom';
import { select } from '@wallarm-org/behaviors';
import { useMergedRef, usePart, useSelectState } from '@wallarm-org/behaviors/react';
import {
  filterDropdownClearClassName,
  filterDropdownLabelVariants,
} from '../../../components/FilterDropdown/classes';
import { ChevronRight, X } from '../../../icons';
import { filterPillRecipe, filterPillTriggerRecipe } from '../../../recipes';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { SelectArrow } from '../Select/SelectTriggerParts';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';
import { useFilterCascadeContext, usePathNodes } from './FilterCascadeContext';

export interface FilterCascadeClearProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    TestableProps {
  ref?: Ref<HTMLButtonElement>;
}

/**
 * The ✕ that clears the path. `FilterCascadeTrigger` renders one on its own; pass a
 * `FilterCascadeClear` as the trigger's child to replace it (for example to add attributes).
 * Renders only while a path is picked, and hands focus back to the trigger before it disappears.
 */
export const FilterCascadeClear: FC<FilterCascadeClearProps> = ({
  ref,
  className,
  children,
  disabled,
  onClick,
  'aria-label': ariaLabel,
  'data-testid': testIdProp,
  ...props
}) => {
  const { value, label, clear, triggerRef, disabled: rootDisabled } = useFilterCascadeContext();
  const testId = useTestId('clear', testIdProp);
  if (value.length === 0) return null;

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (event.defaultPrevented) return;
    event.stopPropagation();
    // The ✕ unmounts once the path is empty: the focus goes to the trigger, not <body>.
    clearToTrigger(clear, triggerRef, event.nativeEvent);
  };

  return (
    <button
      type='button'
      {...props}
      ref={ref}
      data-slot='filter-cascade-clear'
      data-testid={testId}
      aria-label={ariaLabel ?? `Clear ${label}`}
      // A disabled root always wins; the ✕ can still be disabled on its own.
      disabled={rootDisabled || disabled}
      onClick={handleClick}
      className={cn(filterDropdownClearClassName, className)}
    >
      {children ?? <X size='md' />}
    </button>
  );
};

FilterCascadeClear.displayName = 'FilterCascadeClear';

export interface FilterCascadeTriggerProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'>,
    TestableProps {
  ref?: Ref<HTMLButtonElement>;
  /** Only a `<FilterCascadeClear />`, to replace the default ✕ (for example to add attributes). */
  children?: ReactNode;
}

const CLEAR_KEYS = new Set(['Backspace', 'Delete']);

/**
 * Clears, then focuses the trigger as it is after the clear: unset, the control loses its tooltip
 * and the trigger remounts (DS focuses the old one first, so the focus drops to the page).
 */
const clearToTrigger = (
  clear: (event?: Event) => void,
  trigger: { current: HTMLButtonElement | null },
  event: Event,
) => {
  flushSync(() => clear(event));
  trigger.current?.focus();
};
const isOpen = (state: { open: boolean }) => state.open;
/** @internal The pill's pressed look while the menu is open, whatever the tooltip says. */
export const OPEN_LOOK = 'data-open:overlay-states-primary-pressed';

/**
 * The 36px pill (`filterPillRecipe`), dashed while unset, solid once a path is picked, around the
 * kernel trigger. It reads «Name» and then «Name · ● a › ● b»; only the earlier segments truncate,
 * the last one stays whole, and a tooltip carries the whole path. The ✕ clears the path; so do
 * Backspace and Delete on the focused trigger.
 */
export const FilterCascadeTrigger: FC<FilterCascadeTriggerProps> = ({
  ref,
  className,
  children,
  onKeyDown,
  'aria-label': ariaLabel,
  'data-testid': testIdProp,
  ...props
}) => {
  const { accessors, label, value, clear, triggerRef, disabled } = useFilterCascadeContext();
  const path = usePathNodes(value);
  const testId = useTestId('trigger', testIdProp);
  const controlTestId = useTestId('control');
  const open = useSelectState(isOpen) ?? false;
  const mergedRef = useMergedRef(ref, triggerRef);
  const fullPath = path.map(node => node.label).join(' › ');
  const isSet = value.length > 0;

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || !isSet || !CLEAR_KEYS.has(event.key)) return;
    event.preventDefault();
    clearToTrigger(clear, triggerRef, event.nativeEvent);
  };

  const customClear = Children.toArray(children).find(
    child => isValidElement(child) && child.type === FilterCascadeClear,
  );

  // The kernel trigger under DS's `data-slot`, so the pill's focus ring follows it.
  const button = usePart(
    select,
    'trigger',
    {},
    {
      ...props,
      ref: mergedRef,
      'data-testid': testId,
      'aria-label': ariaLabel ?? (isSet ? `${label}, ${fullPath}` : label),
      onKeyDown: handleKeyDown,
      className: cn(filterPillTriggerRecipe({ clearable: isSet }), className),
      children: (
        <>
          <span className='flex min-w-0 items-center gap-4 overflow-hidden'>
            <span className={filterDropdownLabelVariants({ emphasis: 'name' })}>{label}</span>
            {/* Figma: each level is a dotted text badge (xs medium, 20px), › between them. Only
                the earlier segments truncate, at 120px; the last one never does. */}
            {path.length > 0 && (
              <span className='flex min-w-0 items-center'>
                {path.map((node, index) => {
                  const last = index === path.length - 1;
                  const icon = node.data === undefined ? null : accessors.getIcon?.(node.data);
                  return (
                    <Fragment key={node.value}>
                      {index > 0 && (
                        <ChevronRight size='sm' className='shrink-0 text-icon-secondary' />
                      )}
                      <span
                        data-slot='filter-cascade-segment'
                        className={cn(
                          'inline-flex h-20 min-w-0 items-center gap-4 px-6 text-xs font-medium',
                          last ? 'shrink-0' : 'max-w-120',
                        )}
                      >
                        {icon}
                        <span className='truncate'>{node.label}</span>
                      </span>
                    </Fragment>
                  );
                })}
              </span>
            )}
          </span>
          {!isSet && <SelectArrow className='text-icon-primary' />}
        </>
      ),
    },
    'button',
    'filter-dropdown-trigger',
  );

  const control = (
    <div
      data-slot='filter-cascade-control'
      data-testid={controlTestId}
      data-state={open ? 'open' : 'closed'}
      data-disabled={disabled ? '' : undefined}
      // The tooltip trigger's `data-state` replaces the menu's once a path is set (DS's control
      // keeps the menu's): the pressed look while the menu is open reads `data-open` too.
      data-open={open ? '' : undefined}
      // A path is wider than one value: lift the 180px cap, the segments truncate on their own.
      className={cn(
        filterPillRecipe({ applied: isSet, clearable: isSet }),
        'max-w-full',
        OPEN_LOOK,
      )}
    >
      {button}
      {customClear ?? <FilterCascadeClear />}
    </div>
  );

  // Figma: the tooltip carries the whole chain, whatever the pill truncated; it anchors on the
  // control it wraps (DS anchors it by the control's id).
  if (!isSet) return control;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{control}</TooltipTrigger>
      <TooltipContent>
        {label} — {fullPath}
      </TooltipContent>
    </Tooltip>
  );
};

FilterCascadeTrigger.displayName = 'FilterCascadeTrigger';
