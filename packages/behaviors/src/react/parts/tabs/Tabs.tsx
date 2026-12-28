import { tabs } from '../../../primitives/tabs/tabsPrimitive';
import { createParts } from '../../createParts';

/**
 * Unstyled Tabs parts on the behaviors kernel; published from `./react` as `Tabs<Part>` (see `react/primitives.ts`).
 * @stable
 */
export const { Root, List, Trigger, Indicator, Content } = createParts(tabs, {
  root: 'div',
  list: 'div',
  trigger: 'button',
  indicator: 'span',
  content: 'div',
});
