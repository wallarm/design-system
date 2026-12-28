import type { FC, PropsWithChildren } from 'react';

import { SelectTrigger, useSelectState } from '@wallarm-org/behaviors/react';

import { Tag, type TagProps } from '../../../components/Tag';
import { definedProps } from '../Field/FieldContext';
import { useSelectContext } from './SelectContext';
import { SelectArrow, SelectControl } from './SelectTriggerParts';

export type SelectButtonTagProps = Omit<TagProps, 'disabled'>;

const isOff = (state: { disabled: boolean; fieldsetDisabled: boolean }) =>
  state.disabled || state.fieldsetDisabled;

/** A `Tag`-shaped trigger: its children (often `SelectButtonTagValue`) and a chevron. */
export const SelectButtonTag: FC<PropsWithChildren<SelectButtonTagProps>> = ({
  children,
  ...props
}) => {
  const disabled = useSelectState(isOff) ?? false;
  const { trigger } = useSelectContext();

  return (
    <SelectControl>
      <SelectTrigger asChild>
        <Tag {...trigger} {...definedProps(props)} disabled={disabled}>
          {children}

          <SelectArrow />
        </Tag>
      </SelectTrigger>
    </SelectControl>
  );
};

SelectButtonTag.displayName = 'SelectButtonTag';
