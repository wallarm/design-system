import {
  type ButtonHTMLAttributes,
  Children,
  type FC,
  type HTMLAttributes,
  isValidElement,
  type Ref,
} from 'react';

import type { ChangeSource } from '@wallarm-org/behaviors';
import { AvatarRoot } from '@wallarm-org/behaviors/react';

import { AvatarContent } from '../../../components/Avatar/AvatarContent';
import { AvatarSizeProvider } from '../../../components/Avatar/AvatarContext';
import { type AvatarSize, avatarVariants } from '../../../components/Avatar/classes';
import { cn } from '../../../utils/cn';
import { type TestableProps, TestIdProvider } from '../../../utils/testId';

export type { AvatarSize };
/** The image status. The callback only ever reports 'loaded' | 'error'; a handler annotated with
 *  this wider union still fits. */
export type AvatarStatus = 'loading' | 'loaded' | 'error';
export type AvatarStatusChangeReason = 'image-load' | 'image-error';
/** Read-only state: no cancel()/canceled (a veto would leave a loaded photo hidden). */
export interface AvatarStatusChangeDetails {
  reason: AvatarStatusChangeReason;
  /** The img load/error event; undefined when the status was known at bind (cached, no src). */
  event?: Event;
  /** How the user caused it, like `keyboard`; `programmatic` for a script, `agent` for an agent. */
  source: ChangeSource;
}

export interface AvatarProps extends HTMLAttributes<HTMLElement>, TestableProps {
  /** The span, or the asChild child. */
  ref?: Ref<HTMLElement>;
  /** Read by every part. Default 'lg'. */
  size?: AvatarSize;
  /** Render the single child element (e.g. `<button type='button'>`) as the root. Default false. */
  asChild?: boolean;
  /** Called when the image settles to `loaded` or `error`; never for `loading`, nor on a repeat. */
  onStatusChange?: (
    status: Exclude<AvatarStatus, 'loading'>,
    details: AvatarStatusChangeDetails,
  ) => void;
}

/** Untyped on the root (they belong on the asChild child), but `FileUploadTrigger asChild` still
 *  delivers `disabled` at runtime. */
type ButtonAttributes = Pick<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'disabled' | 'type' | 'name' | 'value' | 'form'
>;

/**
 * A user's photo on a rounded plate, falling back to initials or an icon while the photo loads,
 * when it fails, or when there is none. Add `AvatarContent` for the user item: plate + name
 * (+ description) in one row. The image status is the behaviors `avatar` primitive; the root is
 * the behaviors `AvatarRoot` span (or the asChild child), whose `dataSlot` takes a `data-slot` passed
 * in (FileUploadTrigger, NavRail).
 */
export const Avatar: FC<AvatarProps> = ({
  ref,
  size = 'lg',
  asChild = false,
  onStatusChange,
  className,
  children,
  'data-testid': testId,
  ...rest
}) => {
  // Button attributes and `data-slot` aren't declared props, but untyped callers pass them.
  const all: typeof rest & Partial<ButtonAttributes> & { 'data-slot'?: string } = rest;
  const { disabled, type, name, value, form, 'data-slot': dataSlot, ...props } = all;
  // A labelled standalone plate is an image; an asChild root keeps its own role. A user
  // item (with AvatarContent) gets none: role=img would hide its visible name from assistive tech.
  const hasContent = Children.toArray(children).some(
    child => isValidElement(child) && child.type === AvatarContent,
  );
  const role = props.role ?? (props['aria-label'] && !asChild && !hasContent ? 'img' : undefined);
  // Button attributes only reach the asChild child (`type` only when given); a span root drops them.
  const buttonAttributes = asChild
    ? Object.fromEntries(
        Object.entries({ disabled, type, name, value, form }).filter(([, v]) => v !== undefined),
      )
    : {};
  // Notification details: a fresh { reason, event, source }, never the kernel's cancelable object.
  const handleStatusChange = (
    status: Exclude<AvatarStatus, 'loading'>,
    details: AvatarStatusChangeDetails,
  ) =>
    onStatusChange?.(status, {
      reason: details.reason,
      event: details.event,
      source: details.source,
    });

  return (
    <TestIdProvider value={testId}>
      <AvatarSizeProvider value={size ?? 'lg'}>
        <AvatarRoot
          {...props}
          {...buttonAttributes}
          // A data-slot passed in (FileUploadTrigger, NavRail) replaces the part's `avatar`.
          dataSlot={dataSlot}
          ref={ref}
          role={role}
          data-testid={testId}
          className={cn(avatarVariants({ size }), className)}
          asChild={asChild}
          onStatusChange={handleStatusChange}
        >
          {children}
        </AvatarRoot>
      </AvatarSizeProvider>
    </TestIdProvider>
  );
};

Avatar.displayName = 'Avatar';
