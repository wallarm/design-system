import { createDialogParts } from '@wallarm-org/behaviors/react';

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

/** The same parts with the `drawer-content` slot, for the lab Drawer. */
export const drawerParts: PanelParts = createDialogParts({
  root: null,
  trigger: 'button',
  backdrop: 'div',
  positioner: 'div',
  content: { as: 'div', slot: 'drawer-content' },
  title: { as: 'h2', slot: 'drawer-title' },
  description: { as: 'div', slot: 'drawer-description' },
  close: { as: 'button', slot: 'drawer-close' },
});

export type PanelParts = typeof dialogParts;

/** The part ids a root `id` seeds: `${id}-trigger|content|title|description`. */
export const seedIds = (id: string) => ({
  trigger: () => `${id}-trigger`,
  content: () => `${id}-content`,
  title: () => `${id}-title`,
  description: () => `${id}-description`,
});
