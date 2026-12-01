import { createCommandParts, createDialogParts } from '@wallarm-org/behaviors/react';

/**
 * The kernel `dialog` parts the lab SearchModal renders. Trigger and content keep the DS slots;
 * backdrop and positioner keep the kernel ones (`dialog-backdrop`, `dialog-positioner`). Title,
 * description and close are not rendered (the content is named by `aria-label`).
 */
export const dialogParts = createDialogParts({
  root: null,
  trigger: { as: 'button', slot: 'search-modal-trigger' },
  backdrop: 'div',
  positioner: 'div',
  content: { as: 'div', slot: 'search-modal-content' },
  title: 'h2',
  description: 'div',
  close: 'button',
});

/**
 * The kernel `command` parts: the field is new (`search-modal-input-field`; DS's `<input>` has no
 * slot, its wrapper keeps `search-modal-input`), the rest keep the DS `search-modal-*` slots.
 */
export const commandParts = createCommandParts({
  root: null,
  input: { as: 'input', slot: 'search-modal-input-field' },
  list: { as: 'div', slot: 'search-modal-body' },
  item: { as: 'button', slot: 'search-modal-item' },
  group: { as: 'div', slot: 'search-modal-group' },
  'group-label': { as: 'div', slot: 'search-modal-group-label' },
  empty: { as: 'div', slot: 'search-modal-empty' },
});
