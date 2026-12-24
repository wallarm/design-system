import type { CSSProperties } from 'react';

import { CSS } from '@dnd-kit/utilities';

import { MOTION_DURATION_MS } from '../../../theme/motion';
import { cn } from '../../../utils/cn';
import { TABLE_DRAGGED_CLASS } from '../classes';

export const TABLE_DND_TRANSITION = {
  duration: MOTION_DURATION_MS.indicator,
  easing: 'var(--ease-out)',
};

interface DndTransformStyle extends CSSProperties {
  '--table-dnd-transform'?: string;
}

export interface TableDndStyles {
  style: DndTransformStyle;
  className: string;
}

interface GetDndStylesParams {
  canDnd: boolean;
  isDragging: boolean;
  transform: Parameters<typeof CSS.Translate.toString>[0];
  transition: string | undefined;
}

export const getDndStyles = ({
  canDnd,
  isDragging,
  transform,
  transition,
}: GetDndStylesParams): TableDndStyles => ({
  style: canDnd ? { '--table-dnd-transform': CSS.Translate.toString(transform) } : {},
  className: cn(
    canDnd &&
      '[transform:var(--table-dnd-transform)] transition-[opacity,color,background-color] duration-fade ease-out',
    canDnd && isDragging && TABLE_DRAGGED_CLASS,
    canDnd && isDragging && 'z-1',
    // dnd-kit suppresses one frame after a reorder or derived transform.
    // Preserve that signal without putting visual declarations in inline styles.
    canDnd &&
      !isDragging &&
      transition &&
      transition.split(' ')[1] !== '0ms' &&
      'transition-[transform,opacity,color,background-color] duration-indicator motion-reduce:transition-[opacity,color,background-color]',
  ),
});
