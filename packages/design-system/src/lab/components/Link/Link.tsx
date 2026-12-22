import type { FC, MouseEventHandler, Ref } from 'react';
import { ButtonRoot, type ButtonRootProps } from '@wallarm-org/behaviors/react';
import type { LinkProps as DsLinkProps } from '../../../components/Link';
import { linkVariants } from '../../../components/Link/classes';
import { cn } from '../../../utils/cn';

/** The DS `LinkProps`; `onClick` may return a Promise, which makes the link pending. */
export type LinkProps = Omit<DsLinkProps, 'onClick'> & {
  onClick?: MouseEventHandler<HTMLAnchorElement> | ButtonRootProps['onClick'];
};

/**
 * The DS `Link` on the behaviors `button` primitive, rendered as its `<a>` (`asChild`): a link host
 * stays a link, and disabled is `aria-disabled` with `tabindex="-1"`, as in the DS. A disabled
 * link's press is refused and prevented, so it no longer navigates (the DS only dropped
 * `onClick`); an `<a>` without `href` becomes a button with a tab stop. `type` is the DS look
 * variant, never the button's type.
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
}) => (
  <ButtonRoot
    {...(props as Omit<ButtonRootProps, 'type'>)}
    ref={ref as Ref<HTMLButtonElement>}
    asChild
    disabled={disabled}
    onClick={onClick as ButtonRootProps['onClick']}
    className={cn(linkVariants({ type, size, weight, disabled }), className)}
  >
    {/* biome-ignore lint/a11y/useValidAnchor: the consumer's href lands through the part. */}
    {asChild ? children : <a>{children}</a>}
  </ButtonRoot>
);

Link.displayName = 'Link';
