import {
  type FC,
  type KeyboardEvent,
  type ReactNode,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import { PATH_SEPARATOR, type PathMatch, type PathNode } from '@wallarm-org/behaviors';
import { SelectLevel, useSelectLevels, useSelectState } from '@wallarm-org/behaviors/react';

import { filterCascadePanelClassNames } from '../../../components/FilterCascade/classes';
import { cn } from '../../../utils/cn';
import { type TestableProps, TestIdProvider, useTestId } from '../../../utils/testId';
import { LevelLoading } from '../../lib/listStatus';
import { useDevWarning, type VirtualOptions, VirtualRows } from '../../lib/virtual';
import { alignPanels } from './alignPanels';
import type { SelectDataItem } from './collection';
import { LevelError } from './LevelError';
import { useSelectContext } from './SelectContext';
import {
  LevelContext,
  LevelRow,
  type SelectLevelData,
  SelectLevelEmpty,
  type SelectLevelItemState,
  SelectLevelItems,
  SelectLevelParentItem,
} from './SelectLevelParts';
import { SelectListbox } from './SelectListbox';

export interface SelectLevelsProps extends TestableProps {
  /** The row's content before its › or ✓; the item's icon, label and description by default. */
  renderItem?: (item: SelectDataItem, state: SelectLevelItemState) => ReactNode;
  /**
   * On top of the top-level panel (FilterCascade's search slot): a bare `SelectSearchInput`. It sits
   * in FilterCascadeSearch's box (`pb-4`), so no `SelectHeader` around it.
   */
  header?: ReactNode;
  /** At the bottom of the top-level panel, e.g. a `SelectFooter` with `SelectApply`. */
  footer?: ReactNode;
  /**
   * Lays a level's rows out (FilterCascadeLevels): group labels, a row set apart. The default is
   * its parent row, then its rows. While a level loads or fails only its parent row stays; the
   * search list ignores it.
   */
  children?: (level: SelectLevelData) => ReactNode;
  /** What the top panel shows when the search matches nothing; a `SelectLevelEmpty` by default. */
  empty?: ReactNode;
  /**
   * The level of a content node (the collection's `isContent`, R76): a `SelectContentLevel` with
   * the fields that commit its custom value. Module-level in stories.
   */
  renderContent?: (node: PathNode) => ReactNode;
}

const openPath = (state: { highlighted: string[] }) => state.highlighted;
const NO_PATH: string[] = [];
const NO_ROWS: readonly PathNode[] = [];

interface LevelWindowProps {
  /** The level's parent (its rows, the parent row first), or `undefined` for the search list. */
  parent: string | null | undefined;
  /** Which entry of the open path sits in these rows: the highlight, or the next level's opener. */
  depth: number;
  scroller: HTMLElement | null;
  options: Required<VirtualOptions>;
  renderRow: (node: PathNode, index: number) => ReactNode;
}

// One panel's rows in view; its entry of the open path stays rendered (R89), so the next panel
// lines up with its opener and ArrowLeft finds it.
const LevelWindow: FC<LevelWindowProps> = ({ parent, depth, scroller, options, renderRow }) => {
  const rows = useSelectState((_state, api) => api.rows(parent)) ?? NO_ROWS;
  const path = useSelectState(openPath) ?? NO_PATH;
  const kept = path[depth];
  const keyAt = (index: number) => rows[index]?.value ?? String(index);
  const keep = () => [rows.findIndex(row => row.value === kept)];
  const renderAt = ({ index }: { index: number }) => {
    const row = rows[index];
    return row ? renderRow(row, index) : null;
  };
  return (
    <VirtualRows
      {...options}
      count={rows.length}
      keyAt={keyAt}
      keep={keep}
      scroller={scroller}
      rowClassName='pb-1'
    >
      {renderAt}
    </VirtualRows>
  );
};

/** The kernel api, to reset the highlight before the search field hands the list over. */
const kernelApi = (
  _state: unknown,
  api: { highlight(value: string | null): void; contentId(): string },
) => api;

// A search result as a row: its own label, where it sits as the path.
const searchNode = (match: PathMatch): PathNode => ({
  value: match.value,
  label: match.labels.at(-1) ?? match.value,
});
const renderMatch = (matches: PathMatch[]) => (_node: PathNode, index: number) => {
  const match = matches[index];
  return (
    match && (
      <LevelRow
        node={searchNode(match)}
        index={index}
        path={match.labels.slice(0, -1).join(PATH_SEPARATOR)}
      />
    )
  );
};

/**
 * The nested levels, as FilterCascade draws them: one 320px panel per open level side by side,
 * each next one lined up with the option that opened it. While a nested `useSelectSearch`
 * (`searchIn: 'all'`) has a query, the top panel lists the matches in the levels loaded so far
 * flat, each with where it sits (`Europe › …`); `'top'` narrows the top level and keeps the
 * levels. A level still loading shows three outlines, a failed one `Couldn’t load` and a Retry,
 * each under the level's parent row (R44: FilterCascade hides that row, which stays highlighted).
 * A render function (`children`) lays each ready level out from the `SelectLevel*` parts.
 */
export const SelectLevels: FC<SelectLevelsProps> = ({
  renderItem,
  header,
  footer,
  children,
  empty,
  renderContent,
  'data-testid': testIdProp,
}) => {
  const testId = useTestId('levels', testIdProp);
  // FilterCascade's ids, `{select}--level` and `{select}--item`, cascade from the Select root; a
  // consumer's own data-testid here scopes the panels and rows under it instead. The header and
  // footer stay under the Select root's (`{select}--search-input`, `{select}--apply`).
  const scope = useTestId(undefined, testIdProp);
  const panelTestId = scope && `${scope}--level`;
  const { search, virtual, status, paged, trigger } = useSelectContext();
  // R50, R86: the kernel's search over the merged tree, so it covers the loaded levels and grows
  // as one loads. `Select` hands it the query.
  const matches = useSelectState((_state, api) => api.results());
  const selectApi = useSelectState(kernelApi);
  const { levels } = useSelectLevels();
  useDevWarning(
    Boolean(virtual) && children !== undefined,
    '[Select] `virtual` windows SelectLevels without a render function: rendering every row.',
  );
  const windowed = children === undefined ? virtual : undefined;
  // Each panel's scroller, by its parent's key (`''` for the top), for its window.
  const [scrollers, setScrollers] = useState<ReadonlyMap<string, HTMLElement>>(() => new Map());
  const panelRef = (key: string) => (el: HTMLDivElement | null) => {
    if (el) setScrollers(map => (map.get(key) === el ? map : new Map(map).set(key, el)));
  };
  const loadingPage = status === 'loading';
  // While a page loads, its outlines stand in for «No results» (UI SDK's `empty && !loading`).
  const noResults = loadingPage ? null : (empty ?? <SelectLevelEmpty />);
  const emptyTop = Boolean(search?.query) && levels[0]?.items.length === 0;
  // The top list's page (or the search list's), after its last row: FilterCascadeLevel's rows.
  const pageRows = loadingPage ? (
    <LevelLoading slot='select-loading-more' data-testid={scope && `${scope}--loading-more`} />
  ) : status === 'error' ? (
    <LevelError
      slot='select-load-error'
      data-testid={scope && `${scope}--load-error`}
      retryTestId={scope && `${scope}--load-more-retry`}
    />
  ) : null;
  const rowRef = useRef<HTMLDivElement>(null);

  // FilterCascadeContent: after every render, move each next panel down so its first row lines up
  // with its opener; and, unlike FilterCascade, again whenever a panel scrolls (a wheel leaves no
  // render behind it).
  useLayoutEffect(() => alignPanels(rowRef.current));
  useLayoutEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const onScroll = () => alignPanels(row);
    // Scroll doesn't bubble: the capture phase hears every panel's.
    row.addEventListener('scroll', onScroll, { capture: true, passive: true });
    return () => row.removeEventListener('scroll', onScroll, { capture: true });
  }, []);

  // FilterCascadeSearch: ArrowDown in the field hands the list over, focus included; the kernel
  // then highlights the first row as the key goes on to the content. Always the first, as DS: a
  // keyboard open has highlighted it already, and the key would move on to the second.
  const handleHeaderKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowDown' || !(event.target instanceof HTMLInputElement)) return;
    selectApi?.highlight(null);
    // The list, by id: it sits beside the header, not around it.
    const own = event.currentTarget.ownerDocument;
    if (selectApi) own.getElementById(selectApi.contentId())?.focus({ preventScroll: true });
  };

  // The search list is the top panel alone; its children keep their places, so the field stays.
  const panels = matches ? levels.slice(0, 1) : levels;

  return (
    <div ref={rowRef} data-slot='select-levels' data-testid={testId} className='flex items-start'>
      {panels.map((level, depth) => {
        if (level.kind === 'content') {
          // The content node is a row of the level before (never a parent row).
          const node = levels[depth - 1]?.items.find(item => item.value === level.parent);
          return (
            <TestIdProvider key={level.parent} value={scope}>
              {node && renderContent?.(node)}
            </TestIdProvider>
          );
        }
        const key = level.parent ?? '';
        const scroller = scrollers.get(key) ?? null;
        const renderLevelRow = (node: PathNode, index: number) =>
          node.value === level.parentItem?.value ? (
            <SelectLevelParentItem index={index} />
          ) : (
            <LevelRow node={node} index={index} />
          );
        return (
          <div
            key={key}
            ref={windowed ? panelRef(key) : undefined}
            data-slot='select-level-panel'
            data-testid={panelTestId}
            // R103: the top panel (the search list too) is the scroller that pages.
            data-load-more={depth === 0 && paged ? '' : undefined}
            className={cn(
              filterCascadePanelClassNames,
              'transition-opacity duration-fade ease-out starting:opacity-0',
            )}
          >
            {depth === 0 && header && (
              // FilterCascadeSearch's box: the field is the panel's first row, 4px above the rows.
              <div
                data-slot='select-levels-header'
                className='pb-4'
                onKeyDown={handleHeaderKeyDown}
              >
                {header}
              </div>
            )}
            {/* The top level is the kernel's List, the tree: the header and footer stay
                beside it, and the next panels' levels join it through `aria-owns`. */}
            {depth === 0 ? (
              <SelectListbox aria-labelledby={trigger?.['aria-labelledby']}>
                <TestIdProvider value={scope}>
                  <LevelContext.Provider value={{ level: { ...level, depth }, renderItem }}>
                    {matches ? (
                      <div className='flex flex-col gap-1'>
                        {matches.length === 0 && noResults}
                        {windowed ? (
                          <LevelWindow
                            parent={undefined}
                            depth={0}
                            scroller={scroller}
                            options={windowed}
                            renderRow={renderMatch(matches)}
                          />
                        ) : (
                          matches.map(match => (
                            <LevelRow
                              key={match.value}
                              node={searchNode(match)}
                              path={match.labels.slice(0, -1).join(PATH_SEPARATOR)}
                            />
                          ))
                        )}
                        {pageRows}
                      </div>
                    ) : (
                      <SelectLevel parent={level.parent} className='flex flex-col gap-1'>
                        {/* A `searchIn: 'top'` query that left the top level empty: its row alone. */}
                        {emptyTop ? (
                          noResults
                        ) : level.status === 'ready' && windowed ? (
                          <LevelWindow
                            parent={level.parent}
                            depth={depth}
                            scroller={scroller}
                            options={windowed}
                            renderRow={renderLevelRow}
                          />
                        ) : level.status === 'ready' ? (
                          (children?.({ ...level, depth }) ?? (
                            <>
                              <SelectLevelParentItem />
                              <SelectLevelItems />
                            </>
                          ))
                        ) : (
                          <SelectLevelParentItem />
                        )}
                        {level.status === 'loading' && (
                          <LevelLoading
                            slot='select-level-loading'
                            data-testid={scope && `${scope}--level-loading`}
                          />
                        )}
                        {level.status === 'error' && level.parent !== null && (
                          <LevelError
                            slot='select-level-error'
                            parent={level.parent}
                            retryTestId={scope && `${scope}--retry`}
                          />
                        )}
                        {level.parent === null && pageRows}
                      </SelectLevel>
                    )}
                  </LevelContext.Provider>
                </TestIdProvider>
              </SelectListbox>
            ) : (
              <TestIdProvider value={scope}>
                <LevelContext.Provider value={{ level: { ...level, depth }, renderItem }}>
                  {matches ? (
                    <div className='flex flex-col gap-1'>
                      {matches.length === 0 && noResults}
                      {windowed ? (
                        <LevelWindow
                          parent={undefined}
                          depth={0}
                          scroller={scroller}
                          options={windowed}
                          renderRow={renderMatch(matches)}
                        />
                      ) : (
                        matches.map(match => (
                          <LevelRow
                            key={match.value}
                            node={searchNode(match)}
                            path={match.labels.slice(0, -1).join(PATH_SEPARATOR)}
                          />
                        ))
                      )}
                      {pageRows}
                    </div>
                  ) : (
                    <SelectLevel parent={level.parent} className='flex flex-col gap-1'>
                      {/* A `searchIn: 'top'` query that left the top level empty: its row alone. */}
                      {emptyTop ? (
                        noResults
                      ) : level.status === 'ready' && windowed ? (
                        <LevelWindow
                          parent={level.parent}
                          depth={depth}
                          scroller={scroller}
                          options={windowed}
                          renderRow={renderLevelRow}
                        />
                      ) : level.status === 'ready' ? (
                        (children?.({ ...level, depth }) ?? (
                          <>
                            <SelectLevelParentItem />
                            <SelectLevelItems />
                          </>
                        ))
                      ) : (
                        <SelectLevelParentItem />
                      )}
                      {level.status === 'loading' && (
                        <LevelLoading
                          slot='select-level-loading'
                          data-testid={scope && `${scope}--level-loading`}
                        />
                      )}
                      {level.status === 'error' && level.parent !== null && (
                        <LevelError
                          slot='select-level-error'
                          parent={level.parent}
                          retryTestId={scope && `${scope}--retry`}
                        />
                      )}
                      {level.parent === null && pageRows}
                    </SelectLevel>
                  )}
                </LevelContext.Provider>
              </TestIdProvider>
            )}
            {depth === 0 && footer}
          </div>
        );
      })}
    </div>
  );
};

SelectLevels.displayName = 'SelectLevels';
