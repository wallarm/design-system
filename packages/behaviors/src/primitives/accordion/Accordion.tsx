import { createParts } from '../../react/createParts';
import { accordion } from './accordionPrimitive';

/** Unstyled Accordion parts on the behaviors kernel; published from `./react` as `Accordion<Part>` (see `react/primitives.ts`). */
export const { Root, Item, Heading, Trigger, Indicator, Content } = createParts(accordion, {
  root: 'div',
  item: 'div',
  heading: 'div',
  trigger: 'button',
  indicator: 'span',
  content: 'div',
});
