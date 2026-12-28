import {
  type ButtonHTMLAttributes,
  type FC,
  Fragment,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
  useRef,
} from 'react';

import { type SelectApi, select } from '@wallarm-org/behaviors';
import { useMergedRef, usePart, useSelectState } from '@wallarm-org/behaviors/react';

import { filterDropdownLabelVariants } from '../../../components/FilterDropdown/classes';
import { NumericBadge } from '../../../components/NumericBadge';
import { ChevronRight } from '../../../icons';
import { filterPillRecipe, filterPillTriggerRecipe } from '../../../recipes';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';
import type { SelectDataItem } from './collection';
import { SelectFilterContext, useSelectContext } from './SelectContext';
import { clearToTrigger, SelectFilterClear } from './SelectFilterClear';
import { SelectFilterText } from './SelectFilterText';
import { SelectArrow } from './SelectTriggerParts';

export interface SelectFilterButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'>, TestableProps {
  ref?: Ref<HTMLButtonElement>;
  /** Attribute name: the pill text, its aria-label and «Clear {label}». */
  label: string;
  /** Single, leaf mode: the text while nothing is picked. Default 'All'. */
  allLabel?: string;
  /**
   * The leading element of a picked item (single) or of each path segment. Default: the item's
   * `leading`, else its `icon`. A method signature, so a callback typed for a narrower item fits.
   */
  renderIcon?(item: SelectDataItem): ReactNode;
  /** In place of the default ✕, a `SelectFilterClear` (for example to add attributes). */
  children?: ReactNode;
  /** The pill's `data-slot`, as a wrapper renames it. Default `select-filter-button`. */
  'data-slot'?: string;
}

const CLEAR_KEYS = new Set(['Backspace', 'Delete']);
/** @internal The path pill's pressed look while the menu is open, whatever the tooltip says. */
export const OPEN_LOOK = 'data-open:overlay-states-primary-pressed';
const NO_PATHS: string[][] = [];

const isOpen = (state: { open: boolean }) => state.open;
const isMultiple = (state: { multiple: boolean }) => state.multiple;
const isOff = (state: { disabled: boolean; fieldsetDisabled: boolean }) =>
  state.disabled || state.fieldsetDisabled;
const pathsOf = (state: { value: string[][] }) => state.value;
const apiOf = (_state: unknown, api: SelectApi) => api;

const itemIcon = (item: SelectDataItem): ReactNode => {
  if (item.leading) return item.leading;
  const Icon = item.icon;
  return Icon ? <Icon /> : null;
};

const DOT = (
  <span aria-hidden className='shrink-0 text-xs text-text-tertiary'>
    •
  </span>
);

/**
 * Any lab Select as the 36px filter pill (`filterPillRecipe`) around the kernel trigger: dashed
 * while unset, solid once set. It reads the value from the Select: a single path
 * (`valueMode='path'`) as «Name · ● a › ● b», the earlier segments truncated and the whole path in
 * a tooltip; `multiple` as «Name», «Name • value» or «Name • N»; a single value as «All» or the
 * value. A path or a multiple value gets a ✕ (`SelectFilterClear`); Backspace and Delete on the
 * trigger clear it too.
 */
export const SelectFilterButton: FC<SelectFilterButtonProps> = ({
  ref,
  label,
  allLabel = 'All',
  // oxlint-disable-next-line typescript/unbound-method -- a callback prop (a method signature for variance), never called on a receiver
  renderIcon = itemIcon,
  className,
  children,
  onKeyDown,
  'aria-label': ariaLabel,
  'data-slot': slot = 'select-filter-button',
  'data-testid': testIdProp,
  ...props
}) => {
  const { itemOf, valueMode, controlRef } = useSelectContext();
  const testId = useTestId('trigger', testIdProp);
  const controlTestId = useTestId('control');
  const open = useSelectState(isOpen) ?? false;
  const multiple = useSelectState(isMultiple) ?? false;
  const disabled = useSelectState(isOff) ?? false;
  const paths = useSelectState(pathsOf) ?? NO_PATHS;
  const api = useSelectState(apiOf);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const mergedRef = useMergedRef(useMergedRef(ref, controlRef), triggerRef);

  const isPath = valueMode === 'path' && !multiple;
  const keys = isPath ? (paths[0] ?? []) : paths.map(path => path.at(-1) ?? '');
  const isSet = keys.length > 0;
  const clearable = isSet && (isPath || multiple);
  const labelOf = (key: string) => itemOf(key)?.label || key;

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || !clearable || !CLEAR_KEYS.has(event.key)) return;
    event.preventDefault();
    clearToTrigger(api, triggerRef, event.nativeEvent);
  };

  let icon: ReactNode;
  let content: ReactNode;
  let composedLabel = label;
  let fullPath = '';
  if (isPath) {
    // The path's items, top first; stops at the first one not known (yet).
    const items: SelectDataItem[] = [];
    for (const key of keys) {
      const item = itemOf(key);
      if (!item) break;
      items.push(item);
    }
    fullPath = items.map(item => item.label).join(' › ');
    if (isSet) composedLabel = `${label}, ${fullPath}`;
    content = (
      <>
        <span className={filterDropdownLabelVariants({ emphasis: 'name' })}>{label}</span>
        {/* Figma: each level is a dotted text badge (xs medium, 20px), › between them. Only the
            earlier segments truncate, at 120px; the last one never does. */}
        {items.length > 0 && (
          <span className='flex min-w-0 items-center'>
            {items.map((item, index) => (
              <Fragment key={item.value}>
                {index > 0 && <ChevronRight size='sm' className='shrink-0 text-icon-secondary' />}
                <span
                  data-slot='filter-cascade-segment'
                  className={cn(
                    'inline-flex h-20 min-w-0 items-center gap-4 px-6 text-xs font-medium',
                    index === items.length - 1 ? 'shrink-0' : 'max-w-120',
                  )}
                >
                  {renderIcon(item)}
                  <span className='truncate'>{item.label}</span>
                </span>
              </Fragment>
            ))}
          </span>
        )}
      </>
    );
  } else if (!multiple) {
    const item = isSet ? itemOf(keys[0] ?? '') : undefined;
    if (item) icon = renderIcon(item);
    const text = isSet ? labelOf(keys[0] ?? '') : allLabel;
    content = <SelectFilterText text={text} emphasis={isSet ? 'value' : 'name'} />;
    if (isSet) composedLabel = `${label}, ${text}`;
  } else if (!isSet) {
    content = <SelectFilterText text={label} emphasis='name' />;
  } else if (keys.length === 1) {
    const text = labelOf(keys[0] ?? '');
    content = (
      <>
        <SelectFilterText text={label} emphasis='name' />
        {DOT}
        <SelectFilterText text={text} emphasis='value' className='min-w-24' />
      </>
    );
    composedLabel = `${label}, ${text}`;
  } else {
    content = (
      <>
        <SelectFilterText text={label} emphasis='name' />
        {DOT}
        <span aria-hidden className='inline-flex shrink-0'>
          <NumericBadge type='secondary' color='neutral'>
            {keys.length}
          </NumericBadge>
        </span>
      </>
    );
    composedLabel = `${label}, ${keys.length} selected: ${keys.map(labelOf).join(', ')}`;
  }

  // The kernel trigger under DS FilterDropdown's `data-slot`, so the pill's focus ring follows it.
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

  const pill = filterPillRecipe({ applied: isSet, clearable });
  const control = (
    <div
      data-slot={slot}
      data-testid={controlTestId}
      data-state={open ? 'open' : 'closed'}
      data-disabled={disabled ? '' : undefined}
      // A path's tooltip trigger `data-state` replaces the menu's once it is set: the pressed look
      // while the menu is open reads `data-open` too.
      data-open={isPath && open ? '' : undefined}
      // A path is wider than one value: lift the 180px cap, the segments truncate on their own.
      className={isPath ? cn(pill, 'max-w-full', OPEN_LOOK) : pill}
    >
      {button}
      <SelectFilterContext value={{ label, clearable, triggerRef }}>
        {children ?? <SelectFilterClear />}
      </SelectFilterContext>
    </div>
  );

  // Figma: the tooltip carries the whole path, whatever the pill truncated; it anchors on the
  // control it wraps.
  if (!isPath || !isSet) return control;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{control}</TooltipTrigger>
      <TooltipContent>
        {label} — {fullPath}
      </TooltipContent>
    </Tooltip>
  );
};

SelectFilterButton.displayName = 'SelectFilterButton';
