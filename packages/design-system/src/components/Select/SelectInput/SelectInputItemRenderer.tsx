import type { FC } from 'react';

import { useSelectContext } from '@ark-ui/react/select';

import { useTestId } from '../../../utils/testId';
import { Tag, TagClose } from '../../Tag';
import { TAG_SIZE_BY_SELECT_SIZE } from '../classes';
import type { SelectDataItem } from '../types';

type SelectInputItemRendererProps = {
  item: SelectDataItem;
  /** `SelectInput`'s own size — chips scale down with it, see `TAG_SIZE_BY_SELECT_SIZE`. */
  size?: 'small' | 'medium' | 'default' | 'inline-edit';
};

export const SelectInputItemRenderer: FC<SelectInputItemRendererProps> = ({
  item,
  size = 'default',
}) => {
  const { value, setValue } = useSelectContext();
  const testId = useTestId('tag');
  // Derived from the Select (not the tag) to keep the pre-existing `{select}--close`.
  const closeTestId = useTestId('close');

  const handleRemove = () => {
    const nextValue = value.filter(v => v !== item.value);

    setValue(nextValue);
  };

  const Icon = item.icon;

  return (
    <Tag size={TAG_SIZE_BY_SELECT_SIZE[size]} data-testid={testId}>
      {item.leading ?? (Icon && <Icon />)}

      {item.label}

      <TagClose onClick={handleRemove} data-testid={closeTestId} />
    </Tag>
  );
};
