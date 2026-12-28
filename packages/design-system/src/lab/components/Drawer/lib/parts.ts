import { createDialogParts, createDrawerParts } from '@wallarm-org/behaviors/react';

/**
 * The kernel `dialog` parts the lab Dialog and Drawer render. Trigger, backdrop and positioner keep
 * the kernel slots (`dialog-trigger`, …); content, title, description and close take the DS ones.
 */
export const dialogParts = createDialogParts({
  root: null,
  trigger: 'button',
  backdrop: 'div',
  positioner: 'div',
  content: { as: 'div', slot: 'dialog-content' },
  title: { as: 'h2', slot: 'drawer-title' },
  description: { as: 'div', slot: 'drawer-description' },
  close: { as: 'button', slot: 'drawer-close' },
});

/**
 * The kernel `drawer` parts the lab Drawer renders, with the same slots and `drawer-content`. The
 * drawer slots extend the dialog's, so the panel core renders them as `PanelParts`; the Drawer root
 * and the resize handle read `labDrawerParts` for the size.
 */
export const labDrawerParts = createDrawerParts({
  root: null,
  // The lab Dialog's slots (the API's DOM table), not the kernel's `drawer-*`.
  trigger: { as: 'button', slot: 'dialog-trigger' },
  backdrop: { as: 'div', slot: 'dialog-backdrop' },
  positioner: { as: 'div', slot: 'dialog-positioner' },
  content: { as: 'div', slot: 'drawer-content' },
  title: { as: 'h2', slot: 'drawer-title' },
  description: { as: 'div', slot: 'drawer-description' },
  close: { as: 'button', slot: 'drawer-close' },
  handle: 'button',
  'resize-handle': 'div',
});

/** The parts the panel core renders, which the dialog and the drawer sets both have. */
export type PanelParts = Pick<
  typeof dialogParts,
  'useRoot' | 'Trigger' | 'Backdrop' | 'Positioner' | 'Content' | 'Title' | 'Description' | 'Close'
>;

export const drawerParts: PanelParts = labDrawerParts;

/** The part ids a root `id` seeds: `${id}-trigger|content|title|description`. */
export const seedIds = (id: string) => ({
  trigger: () => `${id}-trigger`,
  content: () => `${id}-content`,
  title: () => `${id}-title`,
  description: () => `${id}-description`,
});
