// The DS oracle: components/Overlay/classes.test.ts, unchanged but for the import line. The twin is
// the DS Overlay, so this is the string it draws with.
import { describe, expect, it } from '@rstest/core';

import { overlayClassNames } from '../../../components/Overlay/classes';

describe('Overlay recipes', () => {
  it('overlayClassNames is the blurred backdrop with the scrim motion on the drawer layer', () => {
    expect(overlayClassNames).toBe(
      'fixed inset-0 motion-scrim backdrop-blur-xs bg-component-dialog-overlay z-[calc(var(--drawer-overlay-z-index)+(var(--layer-index,0)*var(--drawer-level-ratio)))]',
    );
  });
});
