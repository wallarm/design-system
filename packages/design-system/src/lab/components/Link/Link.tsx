import type { FC, MouseEvent, MouseEventHandler } from 'react';

import { ButtonRoot, type ButtonRootProps, Slot } from '@wallarm-org/behaviors/react';

import type { LinkProps as DsLinkProps } from '../../../components/Link';
import { linkVariants } from '../../../components/Link/classes';
import { cn } from '../../../utils/cn';

/** The DS `LinkProps`; `onClick` may return a Promise, which makes the link pending. */
export type LinkProps = Omit<DsLinkProps, 'onClick'> & {
  onClick?: MouseEventHandler<HTMLAnchorElement> | ButtonRootProps['onClick'];
};

const isAnchorClick = (event: MouseEvent<HTMLElement>): event is MouseEvent<HTMLAnchorElement> =>
  event.currentTarget instanceof HTMLAnchorElement;

/**
 * The DS `Link` on the behaviors `button` primitive, rendered as its `<a>` (`asChild`): a link host
 * stays a link, and disabled is `aria-disabled` with `tabindex="-1"`, as in the DS. A disabled
 * link's press is refused and prevented, so it no longer navigates (the DS only dropped
 * `onClick`); an `<a>` without `href` becomes a button with a tab stop. `type` is the DS look
 * variant, never the button's type. The `<a>` attributes and `ref` land through a `Slot` (the
 * part's props are a `<button>`'s); `onClick` runs for a press on an `<a>`.
 */
export const Link: FC<LinkProps> = ({
  className,
  asChild = false,
  type = 'default',
  size = 'lg',
  weight = 'regular',
  disabled = false,
  onClick,
  ref,
  children,
  ...props
}) => {
  const handleClick: ButtonRootProps['onClick'] =
    onClick && ((event, details) => (isAnchorClick(event) ? onClick(event, details) : undefined));
  return (
    <ButtonRoot
      asChild
      disabled={disabled}
      onClick={handleClick}
      className={cn(linkVariants({ type, size, weight, disabled }), className)}
    >
      <Slot {...props} ref={ref}>
        {/* oxlint-disable-next-line jsx-a11y/anchor-is-valid -- the consumer's href lands through the Slot */}
        {asChild ? children : <a>{children}</a>}
      </Slot>
    </ButtonRoot>
  );
};

Link.displayName = 'Link';
