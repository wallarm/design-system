import { accordion } from '../../../primitives/accordion/accordionPrimitive';
import { createParts } from '../../createParts';

/**
 * Unstyled Accordion parts on the behaviors kernel; published from `./react` as `Accordion<Part>` (see `react/primitives.ts`).
 * @stable
 */
export const { Root, Item, Heading, Trigger, Indicator, Content } = createParts(accordion, {
  root: 'div',
  item: 'div',
  heading: 'div',
  trigger: 'button',
  indicator: 'span',
  content: 'div',
});
