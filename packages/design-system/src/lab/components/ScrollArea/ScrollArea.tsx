import type { ComponentPropsWithRef, ReactElement } from 'react';
import type { TestableProps } from '../../../utils/testId';
import { ScrollAreaRoot } from './ScrollAreaRoot';

/** No `dir` (right to left follows the page, O1) and no `slot` (the root's is internal). */
export interface ScrollAreaProps
  extends Omit<ComponentPropsWithRef<'div'>, 'dir' | 'slot'>,
    TestableProps {}

/**
 * A native scroller with the house scrollbars (Zag's model on the behaviors kernel, R156).
 * Compose `ScrollAreaViewport` › `ScrollAreaContent`, one `ScrollAreaScrollbar` per axis and a
 * `ScrollAreaCorner`. Its `data-testid` is the base of its parts' only; children keep the outer
 * cascade.
 */
export const ScrollArea = (props: ScrollAreaProps): ReactElement => <ScrollAreaRoot {...props} />;

ScrollArea.displayName = 'ScrollArea';
