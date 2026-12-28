import { createParts } from '@wallarm-org/behaviors/react';

import { carousel } from './carouselPrimitive';

export const CarouselParts = createParts(carousel, {
  root: 'div',
  viewport: 'div',
  slide: 'div',
  previous: 'button',
  next: 'button',
  indicators: 'div',
  indicator: 'button',
  rotation: 'button',
});
