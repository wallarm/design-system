import type { FC } from 'react';

import { ScrollerButton, type ScrollerButtonProps } from './ScrollerButton';
export type ScrollerNextProps = ScrollerButtonProps;
export const ScrollerNext: FC<ScrollerNextProps> = props => (
  <ScrollerButton {...props} side='end' />
);
ScrollerNext.displayName = 'ScrollerNext';
