import { createCommandParts, createDialogParts } from '@wallarm-org/behaviors/react';

/**
 * The kernel `dialog` parts the lab Command renders. Trigger and content keep the DS slots;
 * backdrop and positioner keep the kernel ones (`dialog-backdrop`, `dialog-positioner`). Title,
 * description and close are not rendered (the content is named by `aria-label`).
 */
export const dialogParts = createDialogParts({
  root: null,
  trigger: { as: 'button', slot: 'command-trigger' },
  backdrop: 'div',
  positioner: 'div',
  content: { as: 'div', slot: 'command-content' },
  title: 'h2',
  description: 'div',
  close: 'button',
});

/**
 * The kernel `command` parts: the field is new (`command-input-field`; DS's `<input>` has no
 * slot, its wrapper keeps `command-input`), the rest keep the DS `command-*` slots.
 * `status` is not rendered (DS Command has none).
 */
export const commandParts = createCommandParts({
  root: null,
  input: { as: 'input', slot: 'command-input-field' },
  list: { as: 'div', slot: 'command-body' },
  item: { as: 'button', slot: 'command-item' },
  group: { as: 'div', slot: 'command-group' },
  'group-label': { as: 'div', slot: 'command-group-label' },
  empty: { as: 'div', slot: 'command-empty' },
  status: 'div',
});
