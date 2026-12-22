import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  FC,
  MouseEventHandler,
  ReactElement,
  Ref,
} from 'react';
import { MenuItem } from '@wallarm-org/behaviors/react';
import type { BreadcrumbsItemProps } from '../../../components/Breadcrumbs/BreadcrumbsItem';
import { breadcrumbsEllipsisClasses } from '../../../components/Breadcrumbs/classes';
import { dropdownMenuItemVariants } from '../../../components/DropdownMenu/classes';
import { Ellipsis } from '../../../icons';
import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '../DropdownMenu';

export interface BreadcrumbsFoldProps {
  /** The levels that did not fit, in trail order. */
  items: ReactElement<BreadcrumbsItemProps>[];
}

/**
 * The folded middle of a trail: a "…" button that opens a menu of the hidden levels.
 * Placed by `Breadcrumbs` when the trail does not fit; not exported.
 *
 * A level in the menu is the same real link or button it is in the trail, so its `href`,
 * `onClick`, `data-*` and `aria-*` props land on the node the user activates.
 */
export const BreadcrumbsFold: FC<BreadcrumbsFoldProps> = ({ items }) => {
  const testId = useTestId('ellipsis');
  const itemTestId = useTestId('item');
  const itemClasses = cn(dropdownMenuItemVariants({ variant: 'default' }), 'w-full text-left');

  return (
    <li data-slot='breadcrumbs-fold'>
      <DropdownMenu>
        <DropdownMenuTrigger asChild data-testid={testId}>
          <button
            type='button'
            className={cn(breadcrumbsEllipsisClasses)}
            aria-label='Show more breadcrumbs'
          >
            <Ellipsis size='md' />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          {items.map((item, index) => {
            const {
              href,
              onClick,
              children,
              'aria-label': ariaLabel,
              ref,
              // Trail-only props: the menu has its own look, and a folded level is never current.
              className: _className,
              isCurrent: _isCurrent,
              ...rest
            } = item.props;
            const key = item.key ?? index;
            // An icon-only level is named by its `aria-label`; in a menu there is room to show it.
            // The attribute stays on the node too, so the level is named the same in both places.
            const content = (
              <>
                {children}
                {ariaLabel ? <span>{ariaLabel}</span> : null}
              </>
            );

            return (
              <MenuItem key={key} value={String(key)} asChild>
                {href ? (
                  <a
                    data-testid={itemTestId}
                    {...(rest as AnchorHTMLAttributes<HTMLAnchorElement>)}
                    ref={ref as Ref<HTMLAnchorElement>}
                    aria-label={ariaLabel}
                    href={href}
                    onClick={onClick as MouseEventHandler<HTMLAnchorElement>}
                    className={itemClasses}
                  >
                    {content}
                  </a>
                ) : (
                  <button
                    type='button'
                    data-testid={itemTestId}
                    {...(rest as ButtonHTMLAttributes<HTMLButtonElement>)}
                    ref={ref as Ref<HTMLButtonElement>}
                    aria-label={ariaLabel}
                    onClick={onClick as MouseEventHandler<HTMLButtonElement>}
                    className={itemClasses}
                  >
                    {content}
                  </button>
                )}
              </MenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
};

BreadcrumbsFold.displayName = 'BreadcrumbsFold';
