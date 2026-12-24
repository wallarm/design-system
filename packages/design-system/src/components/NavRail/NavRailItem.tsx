import {
  type AnchorHTMLAttributes,
  type ComponentType,
  type FC,
  Fragment,
  type ReactNode,
  type Ref,
  useRef,
} from 'react';

import { composeRefs } from '@radix-ui/react-compose-refs';
import { Slot, Slottable } from '@radix-ui/react-slot';

import type { SvgIconProps } from '../../icons/SvgIcon';
import { cn } from '../../utils/cn';
import { type TestableProps, useTestId } from '../../utils/testId';
import { Avatar, AvatarFallback, AvatarImage } from '../Avatar';
import { Kbd } from '../Kbd';
import { Tooltip } from '../Tooltip';
import { TooltipContent } from '../Tooltip/TooltipContent';
import { TooltipTrigger } from '../Tooltip/TooltipTrigger';
import { navRailItemCompactLabelClassName, navRailItemVariants } from './classes';
import { useNavRailContext } from './NavRailContext';
import { useShortcut } from './useShortcut';

export interface NavRailItemProps extends AnchorHTMLAttributes<HTMLAnchorElement>, TestableProps {
  ref?: Ref<HTMLAnchorElement>;
  asChild?: boolean;
  icon: ComponentType<SvgIconProps>;
  label: ReactNode;
  shortcut?: string[];
  active?: boolean;
  /** Seats the icon on a soft plate, for the signed-in user's item at the foot of the rail. */
  avatar?: boolean;
  /** User photo for the plate (implies `avatar`). The icon shows while it loads and if it fails. */
  avatarSrc?: string;
}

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
  const Comp = asChild ? Slot : 'a';
  const internalRef = useRef<HTMLAnchorElement>(null);
  const hasPlate = avatar || avatarSrc !== undefined;
  const showsLabel = mode === 'expanded' || (mode === 'compact' && !hasPlate);
  // Without a visible label the link would have no name, so hand the label to assistive tech.
  const fallbackName = !showsLabel && typeof label === 'string' ? label : undefined;

  useShortcut(shortcut, internalRef);

  const element = (
    <Comp
      {...props}
      ref={composeRefs(internalRef, ref)}
      aria-label={props['aria-label'] ?? fallbackName}
      aria-current={active ? ('page' as const) : undefined}
      data-slot='nav-rail-item'
      data-testid={testId}
      data-mode={mode}
      className={cn(navRailItemVariants({ mode, active, avatar: hasPlate }), className)}
    >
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
      {/* In compact the avatar item shows the plate alone; the tooltip still names the user. */}
      {showsLabel && mode === 'compact' && (
        <span className={navRailItemCompactLabelClassName}>{label}</span>
      )}
      <Slottable>{children}</Slottable>
    </Comp>
  );

  const hasShortcut = !!shortcut?.length;
  const trigger = props['aria-haspopup'] ? <span className='flex flex-1'>{element}</span> : element;

  return (
    // Keep the trigger tree stable so its label can fade between modes. Holding the
    // tooltip closed still lets Zag process pointerleave (unlike disabled).
    <Tooltip
      open={showsLabel && !hasShortcut ? false : undefined}
      positioning={{ placement: 'right' }}
    >
      <TooltipTrigger asChild>{trigger}</TooltipTrigger>
      <TooltipContent>
        {!showsLabel && label}
        {!showsLabel && hasShortcut && ' '}
        {shortcut?.map((key, index) => (
          <Fragment key={key}>
            {index > 0 && ' then '}
            <Kbd size='small'>{key}</Kbd>
          </Fragment>
        ))}
      </TooltipContent>
    </Tooltip>
  );
};

NavRailItem.displayName = 'NavRailItem';
