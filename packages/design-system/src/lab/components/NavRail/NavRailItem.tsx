import {
  type AnchorHTMLAttributes,
  type ComponentType,
  cloneElement,
  type FC,
  Fragment,
  isValidElement,
  type ReactNode,
  type Ref,
  useId,
  useRef,
} from 'react';

import { useMergedRef, useShortcut } from '@wallarm-org/behaviors/react';

import { Kbd } from '../../../components/Kbd';
import {
  navRailItemCompactLabelClassName,
  navRailItemVariants,
} from '../../../components/NavRail/classes';
import { useNavRailContext } from '../../../components/NavRail/NavRailContext';
import type { SvgIconProps } from '../../../icons/SvgIcon';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { Avatar, AvatarFallback, AvatarImage } from '../Avatar';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';
import { NavRailParts } from './NavRail';

export interface NavRailItemProps extends AnchorHTMLAttributes<HTMLAnchorElement>, TestableProps {
  ref?: Ref<HTMLAnchorElement>;
  asChild?: boolean;
  icon: ComponentType<SvgIconProps>;
  label: ReactNode;
  /** Keys pressed one after another that click the item, like `['g', 'd']` (1 s between keys). */
  shortcut?: string[];
  active?: boolean;
  /** Seats the icon on a soft plate, for the signed-in user's item at the foot of the rail. */
  avatar?: boolean;
  /** User photo for the plate (implies `avatar`). The icon shows while it loads and if it fails. */
  avatarSrc?: string;
}

/**
 * DS NavRailItem on the rail's roving item, the lab Tooltip and Avatar, and the behaviors
 * shortcut sequences (`'g then d'`) in place of the DS `useShortcut`.
 */
export const NavRailItem: FC<NavRailItemProps> = ({
  ref,
  asChild = false,
  icon: Icon,
  label,
  shortcut,
  active = false,
  avatar = false,
  avatarSrc,
  className,
  children,
  'data-testid': testIdProp,
  ...props
}) => {
  const { mode } = useNavRailContext();
  const testId = useTestId('item', testIdProp);
  const key = useId();
  const own = useRef<HTMLAnchorElement>(null);
  const merged = useMergedRef<HTMLAnchorElement>(ref, own);
  const hasPlate = avatar || avatarSrc !== undefined;
  const showsLabel = mode === 'expanded' || (mode === 'compact' && !hasPlate);
  // Without a visible label the link would have no name, so hand the label to assistive tech.
  const fallbackName = !showsLabel && typeof label === 'string' ? label : undefined;

  // DS matches case-insensitively, outside text fields, with no modifier: the shared shortcuts do.
  const clickItem = () => own.current?.click();
  useShortcut(shortcut?.length ? shortcut.join(' then ') : null, clickItem);

  const decor = (
    <>
      <span className='flex shrink-0 items-center justify-center'>
        {hasPlate ? (
          // The plate overhangs the 16px icon slot by 4px on every side, so labels stay aligned.
          <Avatar
            size='md'
            data-slot='nav-rail-item-avatar'
            data-testid={testId && `${testId}--avatar`}
            className='-m-4'
          >
            <AvatarImage src={avatarSrc} />
            <AvatarFallback icon={Icon} />
          </Avatar>
        ) : (
          <Icon size='md' />
        )}
      </span>
      <span
        data-testid={testId && `${testId}--label`}
        data-mode={mode}
        aria-hidden={mode !== 'expanded'}
        className='truncate pl-8 whitespace-nowrap opacity-0 transition-opacity duration-fade-exit ease-out data-[mode=compact]:hidden data-[mode=expanded]:opacity-100 data-[mode=expanded]:duration-fade'
      >
        {label}
      </span>
      {showsLabel && mode === 'compact' && (
        <span className={navRailItemCompactLabelClassName}>{label}</span>
      )}
    </>
  );
  // asChild, as the DS's Radix `Slottable`: the consumer's element takes the icon and label
  // before its own children.
  const child =
    asChild && isValidElement<{ children?: ReactNode }>(children) ? children : undefined;

  const element = (
    <NavRailParts.Item
      {...props}
      ref={merged}
      asChild={!!child}
      value={key}
      current={active}
      aria-label={props['aria-label'] ?? fallbackName}
      aria-current={active ? ('page' as const) : undefined}
      data-slot='nav-rail-item'
      data-testid={testId}
      data-mode={mode}
      className={cn(navRailItemVariants({ mode, active, avatar: hasPlate }), className)}
    >
      {child ? (
        cloneElement(child, undefined, decor, child.props.children)
      ) : (
        <>
          {decor}
          {children}
        </>
      )}
    </NavRailParts.Item>
  );

  const hasShortcut = !!shortcut?.length;
  const trigger = props['aria-haspopup'] ? <span className='flex flex-1'>{element}</span> : element;

  return (
    // Keep the trigger tree stable so its label can fade between modes, as the DS: a visible
    // label without a shortcut leaves the tooltip nothing to add, so it is held closed.
    <Tooltip
      open={showsLabel && !hasShortcut ? false : undefined}
      positioning={{ placement: 'right' }}
    >
      <TooltipTrigger asChild>{trigger}</TooltipTrigger>
      <TooltipContent>
        {!showsLabel && label}
        {!showsLabel && hasShortcut && ' '}
        {shortcut?.map((step, index) => (
          <Fragment key={step}>
            {index > 0 && ' then '}
            <Kbd size='small'>{step}</Kbd>
          </Fragment>
        ))}
      </TooltipContent>
    </Tooltip>
  );
};

NavRailItem.displayName = 'NavRailItem';
