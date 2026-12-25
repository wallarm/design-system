import type { Migration } from '../lib/types';
import { migration as actionBarRename } from './action-bar-rename';
import { migration as avatarSizeRename } from './avatar-size-rename';
import { migration as badgeClickableRole } from './badge-clickable-role';
import { migration as commandRename } from './command-rename';
import { migration as motionTwAnimateRemoved } from './motion-tw-animate-removed';
import { migration as numericBadgeTypeColor } from './numeric-badge-type-color';
import { migration as scrollAreaInternalsRemoved } from './scroll-area-internals-removed';
import { migration as simpleChartsSplit } from './simple-charts-split';
import { migration as textTrackingLarge } from './text-tracking-large';
import { migration as treeBaseRemoved } from './tree-base-removed';

/** Ordered by the major version that introduced each migration (ascending). */
export const migrations: Migration[] = [
  numericBadgeTypeColor,
  avatarSizeRename,
  treeBaseRemoved,
  commandRename,
  simpleChartsSplit,
  motionTwAnimateRemoved,
  actionBarRename,
  scrollAreaInternalsRemoved,
  badgeClickableRole,
  textTrackingLarge,
];
