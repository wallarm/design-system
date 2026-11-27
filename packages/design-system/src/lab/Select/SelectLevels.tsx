import {
  type FC,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  useLayoutEffect,
  useRef,
} from 'react';
import { PATH_SEPARATOR, type PathNode, pathSearch } from '@wallarm-org/behaviors';
import {
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
  SelectLevel,
  SelectRetryTrigger,
  useSelectLevels,
  useSelectState,
} from '@wallarm-org/behaviors/react';
import { Button } from '../../components/Button';
import { Checkmark } from '../../components/Checkmark';
import {
  dropdownMenuItemIndicatorClassName,
  dropdownMenuItemVariants,
} from '../../components/DropdownMenu/classes';
import { Skeleton } from '../../components/Skeleton';
import { Check, ChevronRight } from '../../icons';
import { cn } from '../../utils/cn';
import { type TestableProps, TestIdProvider, useTestId } from '../../utils/testId';
import type { SelectDataItem } from './collection';
import { useSelectContext } from './SelectContext';

export interface SelectLevelItemState {
  /** The row opens a level (a search result never does, as FilterCascade's). */
  branch: boolean;
  /** Selected; with `multiple`, a branch is `'indeterminate'` while only some of its leaves are. */
  checked: boolean | 'indeterminate';
}

export interface SelectLevelsProps extends TestableProps {
  /** The row's content before its › or ✓; the item's icon, label and description by default. */
  renderItem?: (item: SelectDataItem, state: SelectLevelItemState) => ReactNode;
  /** On top of the top-level panel (FilterCascade's search slot), e.g. a `SelectSearchInput`. */
  header?: ReactNode;
  /** At the bottom of the top-level panel, e.g. a `SelectFooter` with `SelectApply`. */
  footer?: ReactNode;
}

// Copies of FilterCascadeLevel / FilterCascadeItem / FilterCascadeEmpty recipes: those files reach
// Ark through `components/DropdownMenu/index.ts`.
const LEVEL_PANEL = cn(
  // Figma `select-menu`: the `DropdownMenu` panel, 320px wide.
  'flex w-320 shrink-0 flex-col gap-1 overflow-y-auto overscroll-none',
  'max-h-[min(400px,var(--available-height))]',
  'rounded-12 border border-border-primary-light bg-bg-surface-2 p-8 shadow-md',
  // Each next level overlaps the previous panel's edge, as nested menus do.
  'not-first:-ml-4',
);
const LEVEL_ITEM = cn(
  dropdownMenuItemVariants({ variant: 'default' }),
  'items-start gap-4 data-[state=checked]:bg-states-primary-active',
);
/** The panels' first row padding plus border: a next panel's top sits this far above its opener. */
const PANEL_INSET = 9;

const NO_RESULTS = (
  <div className='px-8 py-10 text-center text-sm text-text-secondary'>No results</div>
);

const isMultiple = (state: { multiple: boolean }) => state.multiple;

interface LevelRowProps {
  node: PathNode;
  /** A search result's ancestors, joined. */
  path?: string;
  /** The row's item when the collection has none for `node` (a parent row). */
  item?: SelectDataItem;
  renderItem: SelectLevelsProps['renderItem'];
}

/** One row (FilterCascadeItem, `--item`): a `treeitem` in a level, an `option` in the search list. */
const LevelRow: FC<LevelRowProps> = ({ node, path, item: own, renderItem }) => {
  const testId = useTestId('item');
  const { itemOf } = useSelectContext();
  const item = own ?? itemOf(node.value) ?? { value: node.value, label: node.label };
  const multiple = useSelectState(isMultiple) ?? false;
  // R23: the draft while Apply is mounted.
  const check = useSelectState((state, api) =>
    api.checked(state.draft ?? state.value, state.multiple, node.value),
  );
  const checked = check === 'indeterminate' ? check : check === 'checked';
  const branch = path === undefined && Boolean(node.children || node.lazy);
  const Icon = item.icon;
  const description = path || item.description;

  return (
    <SelectItem
      value={node.value}
      disabled={node.disabled}
      data-testid={testId}
      className={LEVEL_ITEM}
    >
      <span className='flex min-w-0 flex-1 items-start gap-8'>
        {multiple && (
          <span aria-hidden data-slot='select-level-checkbox' className='flex shrink-0'>
            <Checkmark checkedState={checked} />
          </span>
        )}
        {renderItem ? (
          renderItem(item, { branch, checked })
        ) : (
          <>
            {(item.leading ?? Icon) && (
              <span className='flex h-20 w-16 shrink-0 items-center justify-center'>
                {item.leading ?? (Icon && <Icon />)}
              </span>
            )}
            <span className='flex min-w-0 flex-1 flex-col'>
              <SelectItemText className='truncate'>{item.label}</SelectItemText>
              {description && (
                <span
                  data-slot={path ? 'select-level-path' : 'select-level-description'}
                  className='truncate text-xs text-text-secondary'
                >
                  {description}
                </span>
              )}
            </span>
          </>
        )}
      </span>
      <span className={cn(dropdownMenuItemIndicatorClassName, 'h-20')}>
        {branch ? (
          <ChevronRight data-slot='select-level-chevron' />
        ) : multiple ? null : (
          <SelectItemIndicator aria-hidden className='flex'>
            <Check />
          </SelectItemIndicator>
        )}
      </span>
    </SelectItem>
  );
};

// FilterCascadeLevel's LevelLoading: three option outlines (Task 1 L2), without its inner aria-busy
// (the level group has it, R45).
const SKELETON_WIDTHS = [64, 48, 56];

// The Retry button unmounts as the level loads again: keep the focus in the list (FilterCascade
// drops it to the body, E2).
const keepFocus = (event: MouseEvent<HTMLButtonElement>) => {
  event.currentTarget.closest<HTMLElement>('[role=listbox]')?.focus({ preventScroll: true });
};

/**
 * The nested levels, as FilterCascade draws them: one 320px panel per open level side by side,
 * each next one lined up with the option that opened it. While a nested `useSelectSearch`
 * (`searchIn: 'all'`) has a query, the top panel lists the matches in the levels loaded so far
 * flat, each with where it sits (`Europe › …`); `'top'` narrows the top level and keeps the
 * levels. A level
 * still loading shows three outlines, a failed one `Couldn’t load` and a Retry, each under the
 * level's parent row (R44: FilterCascade hides that row, which stays highlighted).
 */
export const SelectLevels: FC<SelectLevelsProps> = ({
  renderItem,
  header,
  footer,
  'data-testid': testIdProp,
}) => {
  const testId = useTestId('levels', testIdProp);
  // FilterCascade's ids, `{select}--level` and `{select}--item`, cascade from the Select root; a
  // consumer's own data-testid here scopes the panels and rows under it instead. The header and
  // footer stay under the Select root's (`{select}--search-input`, `{select}--apply`).
  const scope = useTestId(undefined, testIdProp);
  const panelTestId = scope && `${scope}--level`;
  const { search, itemOf } = useSelectContext();
  // R50: over the merged tree, so the search covers the loaded levels and grows as one loads.
  const query = search?.in === 'all' ? search.query : '';
  const filterFn = search?.filterFn;
  const byFilter =
    filterFn &&
    ((label: string, node: PathNode) => {
      const item = itemOf(node.value);
      return item ? filterFn(label, item, query) : false;
    });
  const matches = useSelectState((_state, api) =>
    query ? pathSearch(api.tree(), query, { branches: true, match: byFilter }) : undefined,
  );
  const { levels } = useSelectLevels();
  const rowRef = useRef<HTMLDivElement>(null);

  // FilterCascadeContent: after every render, move each next panel down so its first row lines up
  // with its opener (the expanded branch in the previous panel), as that panel is scrolled now.
  useLayoutEffect(() => {
    const panels = rowRef.current?.querySelectorAll<HTMLElement>(
      ':scope > [data-slot=select-level-panel]',
    );
    if (!panels) return;
    let offset = 0;
    panels.forEach((panel, depth) => {
      if (depth === 0) {
        panel.style.marginTop = '';
        return;
      }
      const previous = panels[depth - 1] as HTMLElement;
      const opener = previous.querySelector<HTMLElement>('[role=treeitem][aria-expanded=true]');
      if (opener)
        offset +=
          opener.getBoundingClientRect().top - previous.getBoundingClientRect().top - PANEL_INSET;
      panel.style.marginTop = `${Math.max(offset, 0)}px`;
    });
  });

  // FilterCascadeSearch: ArrowDown in the field hands the list over, focus included; the kernel
  // then highlights the first row as the key goes on to the content.
  const handleHeaderKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowDown' || !(event.target instanceof HTMLInputElement)) return;
    event.currentTarget.closest<HTMLElement>('[role=listbox]')?.focus({ preventScroll: true });
  };

  // The search list is the top panel alone; its children keep their places, so the field stays.
  const panels = matches ? levels.slice(0, 1) : levels;

  return (
    <div ref={rowRef} data-slot='select-levels' data-testid={testId} className='flex items-start'>
      {panels.map((level, depth) => (
        <div
          key={level.parent ?? ''}
          data-slot='select-level-panel'
          data-testid={panelTestId}
          className={LEVEL_PANEL}
        >
          {depth === 0 && header && (
            // A wrapper for the key only (no box): `contents`.
            <div className='contents' onKeyDown={handleHeaderKeyDown}>
              {header}
            </div>
          )}
          <TestIdProvider value={scope}>
            {matches ? (
              <div className='flex flex-col gap-1'>
                {matches.length === 0 && NO_RESULTS}
                {matches.map(match => (
                  <LevelRow
                    key={match.value}
                    node={{ value: match.value, label: match.labels.at(-1) ?? match.value }}
                    path={match.labels.slice(0, -1).join(PATH_SEPARATOR)}
                    renderItem={renderItem}
                  />
                ))}
              </div>
            ) : (
              <SelectLevel parent={level.parent} className='flex flex-col gap-1'>
                {level.parentItem && (
                  // P5: the branch's own item (its icon), with no description.
                  <LevelRow
                    node={level.parentItem}
                    item={{
                      ...itemOf(level.parent ?? ''),
                      value: level.parentItem.value,
                      label: level.parentItem.label,
                      description: undefined,
                    }}
                    renderItem={renderItem}
                  />
                )}
                {level.status === 'loading' && (
                  <div
                    data-slot='select-level-loading'
                    data-testid={scope && `${scope}--level-loading`}
                    className='flex flex-col gap-1'
                  >
                    {SKELETON_WIDTHS.map(width => (
                      <div key={width} className='flex items-center gap-8 px-8 py-8'>
                        <Skeleton width='16px' height='16px' rounded='full' />
                        <Skeleton width={`${width}%`} height='12px' rounded={4} />
                      </div>
                    ))}
                  </div>
                )}
                {level.status === 'error' && level.parent !== null && (
                  <div
                    data-slot='select-level-error'
                    className='flex items-center justify-between gap-8 py-2 pl-8 text-sm text-text-secondary'
                  >
                    Couldn’t load
                    <SelectRetryTrigger parent={level.parent} asChild>
                      <Button
                        variant='ghost'
                        color='neutral'
                        size='small'
                        data-testid={scope && `${scope}--retry`}
                        onClick={keepFocus}
                      >
                        Retry
                      </Button>
                    </SelectRetryTrigger>
                  </div>
                )}
                {level.items.map(node => (
                  <LevelRow key={node.value} node={node} renderItem={renderItem} />
                ))}
                {/* A `searchIn: 'top'` query that left the top level empty. */}
                {level.parent === null && search?.query && level.items.length === 0 && NO_RESULTS}
              </SelectLevel>
            )}
          </TestIdProvider>
          {depth === 0 && footer}
        </div>
      ))}
    </div>
  );
};

SelectLevels.displayName = 'SelectLevels';
