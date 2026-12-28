// SelectInput's chips: components/OverflowList as SelectInput uses it (its "+N" popover is Ark's
// Popover, so it is drawn here on the lab Popover), with SelectInputItemRenderer's chips.
import type { FC, MouseEvent } from 'react';

import { SelectClearTrigger, useSelectState } from '@wallarm-org/behaviors/react';

import { OVERFLOW_RESERVE_SPACE } from '../../../components/OverflowList/OverflowList.helpers';
import {
  type OverflowListContextValue,
  OverflowListProvider,
  useOverflowListContext,
} from '../../../components/OverflowList/OverflowListContext';
import { OverflowListMoreCount } from '../../../components/OverflowList/OverflowListMoreCount';
import { OverflowListMoreItems } from '../../../components/OverflowList/OverflowListMoreItems';
import { TAG_SIZE_BY_SELECT_SIZE } from '../../../components/Select/classes';
import { Tag, TagClose } from '../../../components/Tag';
import { useOverflowItems } from '../../../hooks/useOverflowItems';
import { X } from '../../../icons';
import { cn } from '../../../utils/cn';
import { TestIdProvider, useTestId } from '../../../utils/testId';
import { Popover, PopoverContent, PopoverTrigger } from '../Popover';
import type { SelectDataItem } from './collection';
import { useSelectedItems } from './SelectContext';

type SelectInputSize = 'small' | 'medium' | 'default' | 'inline-edit';

const renderPopoverItem = (item: SelectDataItem) => <Tag size='large'>{item.label}</Tag>;

/** One selected item: its leading element or icon, its label and a close button that drops it. */
const SelectInputTag: FC<{ item: SelectDataItem; size: SelectInputSize }> = ({ item, size }) => {
  const remove = useSelectState((state, api) => (event: MouseEvent) => {
    api.setValue(
      state.value.filter(path => path.at(-1) !== item.value),
      'remove-press',
      event.nativeEvent,
    );
  });
  const testId = useTestId('tag');
  // Derived from the Select (not the tag) to keep the pre-existing `{select}--close`.
  const closeTestId = useTestId('close');
  const Icon = item.icon;

  return (
    <Tag size={TAG_SIZE_BY_SELECT_SIZE[size]} data-testid={testId}>
      {item.leading ?? (Icon && <Icon />)}

      {item.label}

      <TagClose onClick={remove} data-testid={closeTestId} />
    </Tag>
  );
};

/** The "+N" chip and its popover of hidden chips; a bare chip in the measurement layer. */
const SelectInputMore: FC<{ size: SelectInputSize }> = ({ size }) => {
  const { measuring, hiddenItems } = useOverflowListContext();
  const label = (
    <span>
      +<OverflowListMoreCount />
    </span>
  );
  if (measuring) {
    return (
      <TestIdProvider value={undefined}>
        <Tag size={TAG_SIZE_BY_SELECT_SIZE[size]} asChild>
          <button type='button' tabIndex={-1}>
            {label}
          </button>
        </Tag>
      </TestIdProvider>
    );
  }
  if (hiddenItems.length === 0) return null;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Tag size={TAG_SIZE_BY_SELECT_SIZE[size]} asChild>
          <button type='button' data-slot='overflow-list-more-trigger'>
            {label}
          </button>
        </Tag>
      </PopoverTrigger>
      <PopoverContent minHeight='auto' maxWidth='256px' className='gap-8'>
        <OverflowListMoreItems show='hidden' renderItem={renderPopoverItem} />
      </PopoverContent>
    </Popover>
  );
};

/** The selected items as chips that fold into "+N" when the row runs out of room. */
export const SelectInputTags: FC<{ items: SelectDataItem[]; size: SelectInputSize }> = ({
  items,
  size,
}) => {
  const renderItem = (item: SelectDataItem) => (
    <SelectInputTag key={item.value} item={item} size={size} />
  );
  const renderMore = () => <SelectInputMore size={size} />;
  const { containerRef, visibleItems, hiddenItems, MeasurementContainer } = useOverflowItems({
    items,
    renderItem,
    overflowRenderer: renderMore,
    reserveSpace: OVERFLOW_RESERVE_SPACE,
  });
  // The context is untyped (`unknown` items): its renderer draws only the items given here.
  const context: OverflowListContextValue = {
    allItems: items,
    visibleItems,
    hiddenItems,
    itemRenderer: (item: unknown) => {
      const own = items.find(each => each === item);
      return own ? renderItem(own) : null;
    },
    containerRef,
    measuring: false,
    collapseFrom: 'end',
    testId: undefined,
  };

  return (
    <>
      <OverflowListProvider
        value={{ ...context, visibleItems: [], hiddenItems: items, measuring: true }}
      >
        <MeasurementContainer />
      </OverflowListProvider>
      <div
        ref={containerRef}
        data-slot='overflow-list'
        className={cn(
          'flex w-full min-w-0',
          'flex h-full flex-1 items-center gap-4 overflow-hidden pl-6',
        )}
      >
        {visibleItems.map(renderItem)}
        {hiddenItems.length > 0 && (
          <OverflowListProvider value={context}>{renderMore()}</OverflowListProvider>
        )}
      </div>
    </>
  );
};

/** components/Select/SelectInput/SelectInputClear: clears a multiple select without opening it. */
export const SelectInputClear: FC = () => {
  // DS: shown while `selectedItems` is not empty.
  const multiple = useSelectState(state => state.multiple) ?? false;
  const selectedCount = useSelectedItems().length;
  const show = multiple && selectedCount > 0;
  const handleClear = (event: MouseEvent) => event.stopPropagation();
  if (!show) return null;

  return (
    <SelectClearTrigger
      className={cn(
        'icon-md cursor-pointer text-icon-secondary transition-[color,opacity] hover:not-disabled:text-icon-primary starting:opacity-0',
      )}
      onClick={handleClear}
      asChild
    >
      <X />
    </SelectClearTrigger>
  );
};
