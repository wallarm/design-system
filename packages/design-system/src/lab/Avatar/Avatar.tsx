import {
  type ButtonHTMLAttributes,
  Children,
  type FC,
  type HTMLAttributes,
  isValidElement,
  type ReactElement,
  type Ref,
} from 'react';
import type { VariantProps } from 'class-variance-authority';
import type { AvatarReason } from '@wallarm-org/behaviors';
import { AvatarRoot, Slot } from '@wallarm-org/behaviors/react';
import { AvatarContent } from '../../components/Avatar/AvatarContent';
import { AvatarSizeProvider } from '../../components/Avatar/AvatarContext';
import { avatarVariants } from '../../components/Avatar/classes';
import { cn } from '../../utils/cn';
import { type TestableProps, TestIdProvider } from '../../utils/testId';

/** The DS (Ark) details: the status the image settled to. The callback also gets the kernel's `reason`. */
export type AvatarStatusChangeDetails = { status: 'loaded' | 'error' };

type AvatarButtonAttributes = Pick<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'disabled' | 'type' | 'name' | 'value' | 'form'
>;

interface AvatarBaseProps
  extends HTMLAttributes<HTMLElement>,
    VariantProps<typeof avatarVariants>,
    TestableProps {
  ref?: Ref<HTMLElement>;
  /** Called when the image settles to `loaded` or `error`; never for `loading`, nor on a repeat. */
  onStatusChange?: (details: AvatarStatusChangeDetails & { reason: AvatarReason }) => void;
}

type AvatarRootProps =
  | ({
      /** Root tag. 'button' makes the avatar itself interactive (e.g. inside FileUploadTrigger asChild). */
      as?: 'span';
      /** Render the single child element as the root instead of `as`; takes precedence over it. */
      asChild?: false;
    } & { [K in keyof AvatarButtonAttributes]?: never })
  | ({ as: 'button'; asChild?: false } & AvatarButtonAttributes)
  // The child decides what it is, so button attributes flow through to it.
  | ({ as?: 'span' | 'button'; asChild: true } & AvatarButtonAttributes);

export type AvatarProps = AvatarBaseProps & AvatarRootProps;

/**
 * A user's photo on a rounded plate, falling back to initials or an icon while the photo loads,
 * when it fails, or when there is none. Add `AvatarContent` for the user item: plate + name
 * (+ description) in one row. The image status is the behaviors `avatar` primitive; the root is
 * this file's own element, so a `data-slot` passed in (FileUploadTrigger, NavRail) wins.
 */
export const Avatar: FC<AvatarProps> = ({
  ref,
  size = 'lg',
  as: Tag = 'span',
  asChild = false,
  disabled,
  type,
  name,
  value,
  form,
  onStatusChange,
  className,
  children,
  'data-testid': testId,
  ...props
}) => {
  // A labelled standalone plate is an image; asChild and button roots keep their own role. A user
  // item (with AvatarContent) gets none: role=img would hide its visible name from assistive tech.
  const hasContent = Children.toArray(children).some(
    child => isValidElement(child) && child.type === AvatarContent,
  );
  const role =
    props.role ??
    (props['aria-label'] && !asChild && Tag !== 'button' && !hasContent ? 'img' : undefined);
  // Button attributes only reach a real button or the asChild child; a span root drops them.
  const buttonAttributes =
    asChild || Tag === 'button'
      ? Object.fromEntries(
          Object.entries({ disabled, name, value, form }).filter(([, v]) => v !== undefined),
        )
      : {};
  const handleStatusChange = (status: 'loaded' | 'error', details: { reason: AvatarReason }) =>
    onStatusChange?.({ status, reason: details.reason });

  const rootProps = {
    // Before the spread, so a data-slot passed in (FileUploadTrigger, NavRail) wins.
    'data-slot': 'avatar',
    ...props,
    ...buttonAttributes,
    // A span or a button; the DS casts the same way.
    ref: ref as Ref<HTMLButtonElement>,
    role,
    'data-testid': testId,
    className: cn(avatarVariants({ size }), className),
  };

  return (
    <TestIdProvider value={testId}>
      <AvatarSizeProvider value={size ?? 'lg'}>
        <AvatarRoot onStatusChange={handleStatusChange}>
          {asChild ? (
            // An asChild child receives a consumer `type`; our own button gets it below.
            <Slot {...rootProps} {...(type ? { type } : {})}>
              {children as ReactElement}
            </Slot>
          ) : (
            <Tag {...rootProps} type={Tag === 'button' ? (type ?? 'button') : undefined}>
              {children}
            </Tag>
          )}
        </AvatarRoot>
      </AvatarSizeProvider>
    </TestIdProvider>
  );
};

Avatar.displayName = 'Avatar';
