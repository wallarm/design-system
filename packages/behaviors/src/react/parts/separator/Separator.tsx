// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
import { separator } from '../../../primitives/separator/separatorPrimitive';
import { createParts } from '../../createParts';

const parts = createParts(separator, { root: 'div' });

/**
 * A line between groups of content, announced as a separator unless it's `decorative`; published
 * from `./react` as `SeparatorRoot`. `asChild` renders an `<hr>` or another element instead.
 * @stable
 */
export const { Root } = parts;
