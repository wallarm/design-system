import { createParts } from '@wallarm-org/behaviors/react';

import { mediaScrubber } from './mediaScrubberPrimitive';

export const MediaScrubberParts = createParts(mediaScrubber, {
  root: 'div',
  track: 'div',
  range: 'div',
  thumb: 'div',
  chapter: 'div',
  preview: 'div',
});
