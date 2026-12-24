import type { CSSProperties, FC, HTMLAttributes } from 'react';

import { cn } from '../../../utils/cn';
import { inputVariants } from '../../Input/classes';
import { useFilterInputContext } from '../FilterInputContext';
import { ChipsWithGaps, TrailingGap } from './ChipsWithGaps';
import {
  ACTIONS_PADDING,
  COLLAPSED_MAX_HEIGHT,
  filterInputContainerVariants,
  filterInputInnerVariants,
} from './classes';
import { EditingProvider } from './FilterInputChip/context/EditingContext';
import { FilterInputChip } from './FilterInputChip/FilterInputChip';
import { FilterInputFieldActions } from './FilterInputFieldActions';
import { FilterInputSearch } from './FilterInputSearch';
import { useChipsSplitting } from './hooks/useChipsSplitting';
import { useExpandCollapse } from './hooks/useExpandCollapse';
import { useSegmentEditKeyboard } from './hooks/useSegmentEditKeyboard';

type FilterInputFieldProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'>;

export const FilterInputField: FC<FilterInputFieldProps> = ({ className, ...props }) => {
  const {
    chips,
    buildingChipData,
    buildingChipRef,
    insertIndex,
    insertAfterConnector,
    error,
    onAreaClick,
    onGapClick,
    onChipClick,
    onBuildingChipClick,
    onConnectorChange,
    onChipRemove,
    editingChipId,
    editingSegment,
    editingSide,
    segmentFilterText,
    onSegmentFilterChange,
    onCancelSegmentEdit,
    onCustomValueCommit,
    onCustomAttributeCommit,
    onCustomOperatorCommit,
    onSwitchEditSegment,
    onRemoveEditingChip,
    menuRef,
  } = useFilterInputContext();

  const hasContent = chips.length > 0 || buildingChipData != null;

  const { isExpanded, isOverflowing, innerRef, toggleExpand, multiRow } = useExpandCollapse();

  const { chipsBefore, chipsAfter, hideTrailingGap, hideLeadingGap } = useChipsSplitting(
    chips,
    insertIndex,
    insertAfterConnector,
  );

  const chipsGapProps = {
    onChipClick,
    onConnectorChange,
    onChipRemove,
    onGapClick,
  };

  const { handleSegmentEditKeyDown, handleSegmentEditBlur } = useSegmentEditKeyboard({
    editingChipId,
    editingSegment,
    segmentFilterText,
    chips,
    buildingChipData,
    menuRef,
    onCancelSegmentEdit,
    onCustomValueCommit,
    onCustomAttributeCommit,
    onCustomOperatorCommit,
    onSwitchEditSegment,
    onRemoveEditingChip,
  });

  const viewportStyle: CSSProperties & { '--filter-input-max-height': string } = {
    '--filter-input-max-height': `${COLLAPSED_MAX_HEIGHT}px`,
  };
  const contentStyle: CSSProperties & { '--filter-input-actions-padding': string } = {
    '--filter-input-actions-padding': `${ACTIONS_PADDING}px`,
  };

  return (
    <EditingProvider
      editingChipId={editingChipId}
      editingSegment={editingSegment}
      editingSide={editingSide}
      segmentFilterText={segmentFilterText}
      onSegmentFilterChange={onSegmentFilterChange}
      onSegmentEditKeyDown={handleSegmentEditKeyDown}
      onSegmentEditBlur={handleSegmentEditBlur}
    >
      {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- Border clicks delegate to the existing input; the input and segment controls own keyboard focus and activation. */}
      <div
        className={cn(
          // inputVariants is borrowed for its border/focus-ring look only — its `size`
          // variant now defaults to `h-36 py-8` (WDS-143), which must be neutralized here
          // since this container's height/padding are owned by filterInputContainerVariants
          // (min-h-40, auto-growing across chip rows) and filterInputInnerVariants.
          inputVariants({ error }),
          'h-auto py-0',
          filterInputContainerVariants({ error, multiRow }),
          className,
        )}
        data-slot='filter-input'
        onClick={e => {
          // Wrapper-level click delegation for the gaps the inner content
          // doesn't cover — the field's border, the scroll container and the
          // scrollbar strip. The inner-content onClick handles its own area;
          // skip here to avoid double-firing onAreaClick.
          const t = e.target;
          if (!(t instanceof HTMLElement)) return;
          if (t.closest('[data-filter-input-inner]')) return;
          if (
            t.closest(
              '[data-slot^="segment-"], button, input, [data-slot="filter-input-chip-delete"]',
            )
          ) {
            return;
          }
          onAreaClick();
        }}
        {...props}
      >
        <div
          data-slot='filter-input-viewport'
          tabIndex={-1}
          className={cn(
            'h-auto min-w-0 flex-1 overflow-y-auto overscroll-contain',
            !isExpanded && 'max-h-(--filter-input-max-height)',
          )}
          style={viewportStyle}
        >
          {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- Empty-space clicks delegate to the input; keyboard users enter through the input and the existing gap buttons. */}
          <div
            ref={innerRef}
            data-filter-input-inner=''
            className={cn(
              filterInputInnerVariants({ hasContent }),
              hasContent && 'pr-(--filter-input-actions-padding)',
            )}
            style={contentStyle}
            onClick={e => {
              // Area click: the empty area itself, or the building chip's
              // padding/border (anywhere the user might aim "outside the
              // menu" while still inside the field). Skip interactive
              // children — segments, gap buttons, inline input, action
              // buttons — and committed chips, which the drag-selection +
              // segment-click handlers own.
              const t = e.target;
              if (!(t instanceof HTMLElement)) return;
              if (t === e.currentTarget) {
                onAreaClick();
                return;
              }
              if (
                t.closest(
                  '[data-slot^="segment-"], button, input, [data-slot="filter-input-chip-delete"]',
                )
              ) {
                return;
              }
              if (t.closest('[data-building]')) onAreaClick();
            }}
          >
            <ChipsWithGaps
              chips={chipsBefore}
              hideTrailingGap={hideTrailingGap}
              {...chipsGapProps}
            />

            {buildingChipData ? (
              <FilterInputChip
                ref={buildingChipRef}
                building
                attribute={buildingChipData.attribute}
                operator={buildingChipData.operator}
                value={buildingChipData.value}
                pair={buildingChipData.pair}
                onSegmentClick={onBuildingChipClick}
                className='mx-4'
              />
            ) : (
              <FilterInputSearch hasContent={hasContent} />
            )}

            <ChipsWithGaps chips={chipsAfter} hideLeadingGap={hideLeadingGap} {...chipsGapProps} />

            {chipsAfter.length > 0 && <TrailingGap chips={chipsAfter} onGapClick={onGapClick} />}
          </div>
        </div>

        <FilterInputFieldActions
          isExpanded={isExpanded}
          isOverflowing={isOverflowing}
          onToggleExpand={toggleExpand}
        />
      </div>
    </EditingProvider>
  );
};

FilterInputField.displayName = 'FilterInputField';
