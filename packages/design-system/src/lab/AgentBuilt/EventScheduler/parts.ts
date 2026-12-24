import { createParts } from '@wallarm-org/behaviors/react';

import { eventScheduler } from './eventSchedulerPrimitive';

export const EventSchedulerParts = createParts(eventScheduler, {
  root: 'div',
  axis: 'div',
  hour: 'div',
  day: 'div',
  heading: 'div',
  lane: 'div',
  event: 'button',
  time: 'span',
  handle: 'span',
});
