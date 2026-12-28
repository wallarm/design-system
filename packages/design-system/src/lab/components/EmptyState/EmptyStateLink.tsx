import type { FC } from 'react';

import { useTestId } from '../../../utils/testId';
import { Link, type LinkProps } from '../Link';

export type EmptyStateLinkProps = LinkProps;

/**
 * The DS `EmptyStateLink` on the lab `Link`: `md` by default, the `link` test-id slot. The `button`
 * kernel owns the `<a>`'s `data-slot`, so the DS `empty-state-link` is not passed (empty-state-api #1).
 */
export const EmptyStateLink: FC<EmptyStateLinkProps> = ({ size = 'md', ...props }) => {
  const testId = useTestId('link');

  return <Link {...props} size={size} data-testid={testId} />;
};

EmptyStateLink.displayName = 'EmptyStateLink';
