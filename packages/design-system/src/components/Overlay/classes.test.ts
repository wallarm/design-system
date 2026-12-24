import { describe, expect, it } from '@rstest/core';

import { overlayClassNames } from './classes';

describe('Overlay recipes', () => {
  it('overlayClassNames is the blurred backdrop with the scrim motion on the drawer layer', () => {
    expect(overlayClassNames).toBe(
      'fixed inset-0 motion-scrim backdrop-blur-xs bg-component-dialog-overlay z-[calc(var(--drawer-overlay-z-index)+(var(--layer-index,0)*var(--drawer-level-ratio)))]',
    );
  });
});
