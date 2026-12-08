import type { ButtonHTMLAttributes, FC, Ref } from 'react';
import { usePaginationState } from '@wallarm-org/behaviors/react';
import { PAGINATION_PAGE_SIZE_LABEL } from '../../components/Pagination/constants';
import { Separator } from '../../components/Separator';
import { Text } from '../../components/Text';
import { cn } from '../../utils/cn';
import { useTestId } from '../../utils/testId';
import {
  createListCollection,
  Select,
  SelectButton,
  SelectContent,
  SelectOption,
  SelectOptionIndicator,
  SelectOptionText,
  SelectPositioner,
  type SelectValue,
  type SelectValueChangeDetails,
} from '../Select';

export interface PaginationPageSizeProps
  extends Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    // `color` too: the legacy HTML attribute clashes with the SelectButton `color` variant.
    'children' | 'className' | 'color' | 'value' | 'defaultValue' | 'onChange'
  > {
  /** Selectable items-per-page values. */
  options: number[];
  /** Leading label; the combobox name unless `aria-label` is passed. @default 'Rows per page' */
  label?: string;
  /** On the wrapper `div`; rest props and `ref` land on the combobox. */
  className?: string;
  'data-testid'?: string;
  ref?: Ref<HTMLButtonElement>;
}

/** "Rows per page": the lab Select over `options`, bound to the enclosing Pagination's page size. */
export const PaginationPageSize: FC<PaginationPageSizeProps> = ({
  options,
  label = PAGINATION_PAGE_SIZE_LABEL,
  className,
  'data-testid': testIdProp,
  ...props
}) => {
  const pageSize = usePaginationState(state => state.pageSize);
  const api = usePaginationState((_state, api) => api);
  const testId = useTestId('page-size', testIdProp);
  const collection = createListCollection({
    items: options.map(value => ({ label: String(value), value: String(value) })),
  });
  const handleValueChange = (
    value: SelectValue<false, 'leaf'>,
    details: SelectValueChangeDetails,
  ) => api?.setPageSize(Number(value), { reason: 'item-press', event: details.event });

  return (
    <div className={cn('flex items-center gap-6', className)} data-slot='pagination-page-size'>
      <Text asChild size='sm' weight='medium' color='primary'>
        <span className='whitespace-nowrap'>{label}</span>
      </Text>
      <div className='w-60'>
        <Select
          collection={collection}
          value={String(pageSize)}
          onValueChange={handleValueChange}
          data-testid={testId}
        >
          <SelectButton size='medium' aria-label={label} {...props} />
          <SelectPositioner className='min-w-0 w-88'>
            <SelectContent>
              {collection.items.map(item => (
                <SelectOption key={item.value} item={item}>
                  <SelectOptionText>{item.label}</SelectOptionText>
                  <SelectOptionIndicator />
                </SelectOption>
              ))}
            </SelectContent>
          </SelectPositioner>
        </Select>
      </div>
      <Separator orientation='vertical' />
    </div>
  );
};

PaginationPageSize.displayName = 'PaginationPageSize';
