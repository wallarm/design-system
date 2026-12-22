import type { ReactNode } from 'react';

import { Kbd } from '@wallarm-org/design-system/Kbd';

/** A key in a keyboard table (`[[Enter]]` in a component guide), drawn as a key cap. */
export function KeyCap({ children }: { children: ReactNode }) {
  if (import.meta.env.SSG_MD) return <>{children}</>;
  return (
    <span className='rp-not-doc mr-4 inline-flex align-middle'>
      <Kbd size='small'>{children}</Kbd>
    </span>
  );
}

KeyCap.displayName = 'KeyCap';

// Rspress injects markdown.globalComponents as default imports.
export default KeyCap;
