import { type ChangeDetails, createChange, definePrimitive } from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';

export type DrawerWidthState = { width: number | string | undefined };

export interface DrawerWidthOptions {
  width?: number | string;
  defaultWidth?: number | string;
  onWidthChange?: (width: number, details: ChangeDetails<'drag'>) => void;
}

export interface DrawerWidthApi {
  width(): number | string | undefined;
  /** Asks for `width`; false when the callback canceled it. */
  setWidth(width: number, reason: 'drag', event?: Event): boolean;
}

/**
 * The lab Drawer's width triad (lab-only, the Canvas examples precedent): `defaultWidth` is read
 * once, a defined `width` is controlled, and `onWidthChange` gets the kernel `createChange`
 * details as is, so `details.cancel()` keeps the width. No DOM: the drag lives in the handle.
 */
export const drawerWidth = definePrimitive({
  name: 'drawer-width',
  controlled: ['width'],
  state: (options: DrawerWidthOptions): DrawerWidthState => ({
    width: options.width ?? options.defaultWidth,
  }),
  api: (ctx): DrawerWidthApi => {
    const change = createChange(ctx);
    return {
      width: () => ctx.options().width ?? ctx.store.get().width,
      setWidth: (width, reason, event) => change('width', width, { reason, event }),
    };
  },
  slots: { root: {} },
});

/** The root renders no element; `drawerWidthParts.useRoot` reads the width and the api. */
export const drawerWidthParts = createParts(drawerWidth, { root: null });
