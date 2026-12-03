import type { FC } from 'react';
import { DrawerSkeleton, type DrawerSkeletonProps } from '../Drawer';

export type DialogSkeletonProps = DrawerSkeletonProps;

export const DialogSkeleton: FC<DialogSkeletonProps> = DrawerSkeleton;

DialogSkeleton.displayName = 'DialogSkeleton';
