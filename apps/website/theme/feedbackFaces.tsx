import type { FC } from 'react';

import { SvgIcon, type SvgIconProps } from '@wallarm-org/design-system/icons/SvgIcon';

/**
 * The four faces of the feedback dialog, from Lucide (ISC license): laugh, smile, frown, angry.
 * They live here, not in the design system's icon set, on purpose: that set is generated from
 * the WADS-Iconography page in Figma and these four are not on it yet. Once they are added
 * there and synced (`icons:sync`), import them from the design system and delete this file.
 */
const stroke = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

const Face: FC<SvgIconProps> = ({ children, ...props }) => (
  <SvgIcon {...props} viewBox='0 0 24 24' {...stroke}>
    <circle cx='12' cy='12' r='10' />
    {children}
  </SvgIcon>
);

const eyes = (
  <>
    <line x1='9' x2='9.01' y1='9' y2='9' />
    <line x1='15' x2='15.01' y1='9' y2='9' />
  </>
);

export const FaceLaugh: FC<SvgIconProps> = props => (
  <Face {...props}>
    <path d='M18 13a6 6 0 0 1-6 5 6 6 0 0 1-6-5h12Z' />
    {eyes}
  </Face>
);

export const FaceSmile: FC<SvgIconProps> = props => (
  <Face {...props}>
    <path d='M8 14s1.5 2 4 2 4-2 4-2' />
    {eyes}
  </Face>
);

export const FaceFrown: FC<SvgIconProps> = props => (
  <Face {...props}>
    <path d='M16 16s-1.5-2-4-2-4 2-4 2' />
    {eyes}
  </Face>
);

export const FaceAngry: FC<SvgIconProps> = props => (
  <Face {...props}>
    <path d='M16 16s-1.5-2-4-2-4 2-4 2' />
    <path d='M7.5 8 10 9' />
    <path d='m14 9 2.5-1' />
    <path d='M9 10h.01' />
    <path d='M15 10h.01' />
  </Face>
);
