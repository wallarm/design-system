import { createParts } from '../../react/createParts';
import { tabs } from './tabsPrimitive';

/** Unstyled Tabs parts on the behaviors kernel: a pilot, not exported. */
export const { Root, List, Trigger, Content } = createParts(tabs, {
  root: 'div',
  list: 'div',
  trigger: 'button',
  content: 'div',
});
