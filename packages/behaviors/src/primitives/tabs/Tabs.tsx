import { createParts } from '../../react/createParts';
import { tabs } from './tabsPrimitive';

/** Unstyled Tabs parts on the behaviors kernel; published from `./react` as `Tabs<Part>` (see `react/primitives.ts`). */
export const { Root, List, Trigger, Content } = createParts(tabs, {
  root: 'div',
  list: 'div',
  trigger: 'button',
  content: 'div',
});
