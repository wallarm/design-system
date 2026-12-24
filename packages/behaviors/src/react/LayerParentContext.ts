import { createContext, useContext } from 'react';

import type { Layer } from '../behaviors/popups-and-layers/layers';

/**
 * Reads the layer of the nearest enclosing overlay content, `null` while it is closed.
 * @stable
 */
export type LayerParent = () => Layer | null;

const none: LayerParent = () => null;

/**
 * The open layer of the overlay content around a part, so an overlay opened inside it becomes
 * its logical child wherever it portals: a press inside the child keeps the parent open.
 * @stable
 */
export const LayerParentContext = createContext<LayerParent>(none);

/** @stable */
export const useLayerParent = () => useContext(LayerParentContext);
