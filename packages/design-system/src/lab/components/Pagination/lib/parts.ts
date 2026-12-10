import { pagination } from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';

/**
 * The twin's pagination parts: the DS markup on the behaviors primitive. A page is the DS
 * `pagination-item` button (the kernel's `link` slot, never an anchor), the ellipsis a `div`. The
 * `li` is the kernel's `item` part under its own name, `pagination-list-item`, so no consumer and
 * no twin part writes a raw `li`.
 */
export const parts = createParts(pagination, {
  root: 'nav',
  list: 'ul',
  item: { as: 'li', slot: 'pagination-list-item' },
  link: { as: 'button', slot: 'pagination-item' },
  previous: 'button',
  next: 'button',
  first: 'button',
  last: 'button',
  ellipsis: 'div',
});
