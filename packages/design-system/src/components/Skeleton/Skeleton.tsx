import type { CSSProperties, FC, HTMLAttributes, ReactNode, Ref } from 'react';

import type { VariantProps } from 'class-variance-authority';

import { cn } from '../../utils/cn';
import type { TestableProps } from '../../utils/testId';
import { skeletonVariants } from './classes';

type SkeletonVariantsProps = VariantProps<typeof skeletonVariants>;

type SkeletonDimension = `${number}px` | `${number}%`;

interface SkeletonSharedProps {
  ref?: Ref<HTMLDivElement>;
  loading?: boolean;
}

type SkeletonStandaloneProps = SkeletonSharedProps & {
  width: SkeletonDimension;
  height: SkeletonDimension;
};

type SkeletonWrapProps = SkeletonSharedProps & {
  children: ReactNode;
  width?: never;
  height?: never;
};

export type SkeletonProps = HTMLAttributes<HTMLDivElement> &
  SkeletonVariantsProps &
  TestableProps &
  (SkeletonStandaloneProps | SkeletonWrapProps);

export const Skeleton: FC<SkeletonProps> = ({
  children,
  ref,
  className,
  width,
  height,
  loading = true,
  transparent = true,
  rounded = 6,
  ...props
}) => {
  if (!loading) {
    return <>{children}</>;
  }

  const style = {
    ...(width ? { '--skeleton-width': width } : {}),
    ...(height ? { '--skeleton-height': height } : {}),
  } as CSSProperties;

  return (
    <div
      {...props}
      ref={ref}
      data-slot='skeleton'
      style={style}
      className={cn(
        skeletonVariants({
          transparent,
          rounded,
          withDimensions: !!width && !!height,
          withChildren: !!children,
        }),
        className,
      )}
      aria-hidden
    >
      {children}
    </div>
  );
};

Skeleton.displayName = 'Skeleton';
