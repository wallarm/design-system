import type { FC } from 'react';

import { useSelectedItems } from './SelectContext';

export interface SelectButtonTagValueProps {
  placeholder: string;
}

/** `"{placeholder}: {labels}"`, or the placeholder while nothing is selected. */
export const SelectButtonTagValue: FC<SelectButtonTagValueProps> = ({ placeholder }) => {
  const labels = useSelectedItems().map(item => item.label);

  return labels.length ? `${placeholder}: ${labels.join(', ')}` : placeholder;
};

SelectButtonTagValue.displayName = 'SelectButtonTagValue';
