import type { ComponentType, FC, HTMLAttributes, Ref } from 'react';

import { AvatarFallback as AvatarFallbackPart } from '@wallarm-org/behaviors/react';

import { useAvatarSize } from '../../../components/Avatar/AvatarContext';
import { avatarFallbackVariants, avatarPlateVariants } from '../../../components/Avatar/classes';
import { type SvgIconProps, UserRound } from '../../../icons';
import { cn } from '../../../utils/cn';
import { getInitials } from '../../../utils/getInitials';
import { useTestId } from '../../../utils/testId';

export interface AvatarFallbackProps extends HTMLAttributes<HTMLSpanElement> {
  ref?: Ref<HTMLSpanElement>;
  /** Initials are taken from this: first letter of the first and of the last word (first word only at `sm`). */
  name?: string;
  /** Shown when there are no children and `name` gives no initials. */
  icon?: ComponentType<SvgIconProps>;
}

/** The plate: shown while the photo loads, when it fails, and when there is none. */
export const AvatarFallback: FC<AvatarFallbackProps> = ({
  ref,
  name,
  icon: Icon = UserRound,
  className,
  children,
  ...props
}) => {
  const testId = useTestId('fallback');
  const size = useAvatarSize();
  // A 20px plate fits one letter only: the first word's initial.
  const initials = !name
    ? ''
    : size === 'sm'
      ? (name.trim().split(/\s+/).map(getInitials).find(Boolean) ?? '')
      : getInitials(name);
  const showsInitials = children == null && initials !== '';

  return (
    <AvatarFallbackPart
      // The image's alt or the root's label names the person; initials read aloud are noise.
      // Before the spread, so a consumer can expose meaningful fallback text (aria-hidden={false}).
      aria-hidden
      {...props}
      ref={ref}
      data-testid={testId}
      className={cn(
        avatarPlateVariants({ size }),
        avatarFallbackVariants({ size, initials: showsInitials }),
        className,
      )}
    >
      {children ?? (initials || <Icon size={size === 'xl' ? 'xl' : 'md'} />)}
    </AvatarFallbackPart>
  );
};

AvatarFallback.displayName = 'AvatarFallback';
