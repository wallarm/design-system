import type { FC, HTMLAttributes, ReactNode, Ref } from 'react';

import { useBannerVariant } from '../../../components/Banner/BannerContext';
import { bannerTitleVariants } from '../../../components/Banner/classes';
import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';
import {
  OverflowTooltip,
  OverflowTooltipContent,
  OverflowTooltipTrigger,
} from '../OverflowTooltip';

export interface BannerTitleProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  ref?: Ref<HTMLParagraphElement>;
  children: ReactNode;
  /** Optional inline action rendered next to the title (e.g. a BannerLink). */
  action?: ReactNode;
  /** Maximum number of lines before the message is truncated (default: 1). */
  lineClamp?: number;
}

/** components/Banner BannerTitle on the lab OverflowTooltip: the message, truncated with a tooltip. */
export const BannerTitle: FC<BannerTitleProps> = ({
  ref,
  children,
  action,
  lineClamp = 1,
  className,
  ...props
}) => {
  const testId = useTestId('title');
  const variant = useBannerVariant();
  const clampClass = lineClamp > 1 ? `line-clamp-${lineClamp}` : 'truncate';

  return (
    <div className='flex w-full flex-wrap items-center gap-8'>
      <OverflowTooltip>
        <OverflowTooltipTrigger>
          <p
            {...props}
            ref={ref}
            data-testid={testId}
            className={cn(bannerTitleVariants({ variant }), clampClass, className)}
          >
            {children}
          </p>
        </OverflowTooltipTrigger>
        <OverflowTooltipContent>{children}</OverflowTooltipContent>
      </OverflowTooltip>
      {action}
    </div>
  );
};

BannerTitle.displayName = 'BannerTitle';
