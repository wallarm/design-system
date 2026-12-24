import { MoveDown, MoveUp, MoveVertical } from '../../icons';
import { cn } from '../../utils/cn';
import { useTestId } from '../../utils/testId';

interface TableSortIconProps {
  direction: false | 'asc' | 'desc';
}

/** Keep the original glyphs mounted so every sort state can cross-fade. */
export const TableSortIcon = ({ direction }: TableSortIconProps) => {
  const testId = useTestId('sort-icon');
  const iconClass = 'col-start-1 row-start-1 transition-opacity';

  return (
    <span
      data-slot='table-sort-icon'
      data-testid={testId}
      aria-hidden
      className='grid size-16 place-items-center'
    >
      <MoveUp
        size='sm'
        className={cn(iconClass, direction === 'asc' ? 'opacity-100' : 'opacity-0')}
      />
      <MoveDown
        size='sm'
        className={cn(iconClass, direction === 'desc' ? 'opacity-100' : 'opacity-0')}
      />
      <MoveVertical
        size='sm'
        className={cn(iconClass, direction === false ? 'opacity-100' : 'opacity-0')}
      />
    </span>
  );
};

TableSortIcon.displayName = 'TableSortIcon';
