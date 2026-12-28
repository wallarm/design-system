import type { FC, HTMLAttributes, ReactNode, Ref } from 'react';

import { useBannerVariant } from '../../../components/Banner/BannerContext';
import { bannerDescriptionVariants } from '../../../components/Banner/classes';
import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';
import {
  OverflowTooltip,
  OverflowTooltipContent,
  OverflowTooltipTrigger,
} from '../OverflowTooltip';

export interface BannerDescriptionProps extends HTMLAttributes<HTMLParagraphElement> {
  ref?: Ref<HTMLParagraphElement>;
  children: ReactNode;
}

/** components/Banner BannerDescription on the lab OverflowTooltip: muted text, truncated with a tooltip. */
export const BannerDescription: FC<BannerDescriptionProps> = ({
  ref,
  children,
  className,
  ...props
}) => {
  const testId = useTestId('description');
  const variant = useBannerVariant();

  return (
    <OverflowTooltip>
      <OverflowTooltipTrigger>
        <p
          {...props}
          ref={ref}
          data-testid={testId}
          className={cn(bannerDescriptionVariants({ variant }), 'truncate', className)}
        >
          {children}
        </p>
      </OverflowTooltipTrigger>
      <OverflowTooltipContent>{children}</OverflowTooltipContent>
    </OverflowTooltip>
  );
};

BannerDescription.displayName = 'BannerDescription';
