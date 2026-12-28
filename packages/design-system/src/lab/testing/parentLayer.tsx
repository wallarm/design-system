import type { ReactElement } from 'react';

import { pushLayer } from '@wallarm-org/behaviors';
import { LayerParentContext } from '@wallarm-org/behaviors/react';

/**
 * A kernel dialog-preset layer and a wrapper that makes it the logical parent of the overlays
 * rendered inside, as a lab Dialog content will. `layer.remove()` sends them `parent-close`.
 */
export function parentLayer() {
  const layer = pushLayer({
    preset: 'dialog',
    element: document.body.appendChild(document.createElement('div')),
    onDismiss: () => undefined,
  });
  const wrap = (ui: ReactElement) => (
    <LayerParentContext value={() => layer}>{ui}</LayerParentContext>
  );
  return { layer, wrap };
}
