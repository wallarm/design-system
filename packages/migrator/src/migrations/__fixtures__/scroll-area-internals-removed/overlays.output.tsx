import { NotificationCenterBody } from '@wallarm-org/design-system';
const selectors = [
  'drawer--body--viewport',
  'dialog--body--content',
  'drawer--body--scrollbar--thumb',
  'select--content--viewport',
  'select--content--content',
  'select--content--corner',
  'select--content--option-text',
  'select--content--group-label',
  'filter--list--viewport',
  'notifications--body--content',
  '[data-scope="scroll-area"] [data-part="content"]',
  '[data-part="viewport"][data-overflow-y]',
  '[data-at-bottom]',
  '--scroll-area-overflow-y-end',
];
const body = <NotificationCenterBody ids={{}} asChild />;
export { selectors, body };
