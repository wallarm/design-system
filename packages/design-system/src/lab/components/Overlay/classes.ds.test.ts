// The DS oracle: components/Overlay/classes.test.ts, unchanged but for the import line. The twin is
// the DS Overlay, so this is the string it draws with.
import { describe, expect, it } from '@rstest/core';

import { overlayClassNames } from '../../../components/Overlay/classes';

// The string Overlay.tsx built inline before the move (a pure move).
describe('Overlay recipes', () => {
  it('overlayClassNames is the blurred, fading backdrop on the drawer layer', () => {
    expect(overlayClassNames).toBe(
      'fixed inset-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 transition-opacity duration-200 backdrop-blur-xs bg-component-dialog-overlay z-[calc(var(--drawer-overlay-z-index)+(var(--layer-index,0)*var(--drawer-level-ratio)))]',
    );
  });
});
