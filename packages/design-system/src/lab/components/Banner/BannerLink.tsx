import type { FC } from 'react';

import { useBannerVariant } from '../../../components/Banner/BannerContext';
import { useTestId } from '../../../utils/testId';
import { Link, type LinkProps } from '../Link';

export type BannerLinkProps = Omit<LinkProps, 'type' | 'size'>;

/** components/Banner BannerLink on the lab Link: `alt` on the dark primary banner, `default` elsewhere. */
export const BannerLink: FC<BannerLinkProps> = ({ weight = 'regular', ...props }) => {
  const testId = useTestId('link');
  const variant = useBannerVariant();

  return (
    <Link
      {...props}
      data-testid={testId}
      type={variant === 'primary' ? 'alt' : 'default'}
      size='md'
      weight={weight}
    />
  );
};

BannerLink.displayName = 'BannerLink';
