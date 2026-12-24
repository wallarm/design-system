// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
import { type MouseEvent, type ReactElement, useLayoutEffect, useState } from 'react';

import {
  type ButtonActionDetails,
  type ButtonOptions,
  button,
} from '../../../primitives/button/buttonPrimitive';
import { createParts, type PartProps } from '../../createParts';
import { box } from '../../usePrimitive';

const parts = createParts(button, { root: 'button' });

/**
 * The props of `ButtonRoot`: the `button` options and every `<button>` attribute.
 * @stable
 */
export type ButtonRootProps = Omit<PartProps<'button'>, 'type' | 'onClick'> &
  Omit<ButtonOptions, 'action'> & {
    /**
     * Runs when the button is pressed. Return a Promise to make the button pending until it
     * settles: it gets `aria-busy`, `aria-disabled` and `data-pending`, keeps focus, ignores
     * presses meanwhile, so a form can't submit twice, and says `pendingAnnouncement` after a
     * second. The event's element is whatever `asChild` renders, like a link. `details.source`
     * says how it was pressed, for changes made after an `await`.
     */
    onClick?: (event: MouseEvent<HTMLElement>, details: ButtonActionDetails) => unknown;
  };

/**
 * A button, or a link or any element that acts as one through `asChild`; published from `./react`
 * as `ButtonRoot`. Its `onClick` is the press's action, handed React's event.
 * @stable
 */
export function Root({ onClick, ...props }: ButtonRootProps): ReactElement {
  // React's event of the click being pressed, for the action the part runs right after.
  const [clicked] = useState(() => box<MouseEvent<HTMLElement> | null>(null));
  const [latest] = useState(() => box(onClick));
  useLayoutEffect(() => latest.set(onClick));
  const [action] = useState(() => (event: Event | undefined, details: ButtonActionDetails) => {
    const own = clicked.get();
    if (own && own.nativeEvent === event) return latest.get()?.(own, details);
  });
  const remember = (event: MouseEvent<HTMLElement>) => clicked.set(event);
  return <parts.Root {...props} action={action} onClick={remember} />;
}
Root.displayName = 'ButtonRoot';
