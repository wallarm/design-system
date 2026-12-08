// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
import { collapsible } from '../../../primitives/collapsible/collapsiblePrimitive';
import { createParts } from '../../createParts';

const parts = createParts(collapsible, { root: 'div', trigger: 'button', panel: 'div' });

/**
 * Unstyled Collapsible parts on the behaviors kernel; published from `./react` as
 * `CollapsibleRoot` (holds the open state), `CollapsibleTrigger` (the button with `aria-expanded`)
 * and `CollapsiblePanel` (the content it shows and hides; closed, it leaves the page unless
 * `keepMounted` or `hiddenUntilFound` keeps it).
 * @stable
 */
export const { Root, Trigger, Panel } = parts;
/**
 * `select(state, api)` of the enclosing Collapsible Root (e.g. its `open`, for a chevron).
 * @stable
 */
export const useCollapsibleState = parts.useRoot;
