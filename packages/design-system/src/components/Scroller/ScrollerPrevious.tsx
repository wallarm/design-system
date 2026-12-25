import type { FC } from 'react';

import { ScrollerButton, type ScrollerButtonProps } from './ScrollerButton';
export type ScrollerPreviousProps = ScrollerButtonProps;
export const ScrollerPrevious: FC<ScrollerPreviousProps> = props => (
  <ScrollerButton {...props} side='start' />
);
ScrollerPrevious.displayName = 'ScrollerPrevious';
