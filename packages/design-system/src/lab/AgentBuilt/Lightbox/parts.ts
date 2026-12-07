import { createParts } from '@wallarm-org/behaviors/react';
import { lightbox } from './lightboxPrimitive';

export const LightboxParts = createParts(lightbox, {
  root: 'div',
  thumbnail: 'button',
  viewer: 'div',
  image: 'img',
  counter: 'div',
  previous: 'button',
  next: 'button',
});
