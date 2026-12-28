import type { FC } from 'react';

import { Check, Copy } from '../../../icons';
import type { SvgIconProps } from '../../../icons/SvgIcon';
import { cn } from '../../../utils/cn';
import { useCopyable } from './CopyableContext';

export type CopyableIconProps = SvgIconProps;

/**
 * Swaps between `Copy` and `Check` icons based on the parent `<Copyable>` state.
 *
 * Must be rendered inside a `<Copyable>` tree.
 */
export const CopyableIcon: FC<CopyableIconProps> = ({ className, size, ...props }) => {
  const { copied } = useCopyable();
  return (
    <span
      data-slot='copyable-icon'
      className='inline-grid shrink-0 align-middle [&>*]:col-start-1 [&>*]:row-start-1'
    >
      <Copy
        {...(!copied ? props : {})}
        size={size}
        className={cn(
          'transition-opacity duration-fade ease-out',
          copied ? 'pointer-events-none opacity-0' : 'opacity-100',
          className,
        )}
        aria-hidden={copied ? true : (props['aria-hidden'] ?? !props.title)}
      />
      <Check
        {...(copied ? props : {})}
        size={size}
        className={cn(
          'transition-opacity duration-fade ease-out',
          copied ? 'opacity-100' : 'pointer-events-none opacity-0',
          className,
        )}
        aria-hidden={copied ? (props['aria-hidden'] ?? !props.title) : true}
      />
    </span>
  );
};

CopyableIcon.displayName = 'CopyableIcon';
