// The ARIA roles slots declare: which take focus, and which are static.
/** Roles whose element takes focus: a slot declaring one must declare `focus` (type and dev check). */
export const FOCUSABLE_ROLES = [
  'tab',
  'option',
  'menuitem',
  'menuitemradio',
  'menuitemcheckbox',
  'treeitem',
  'radio',
  'gridcell',
  'button',
  'link',
  'switch',
  'checkbox',
  'slider',
  'spinbutton',
  'combobox',
  'textbox',
  'searchbox',
] as const;

/** @stable */
export type FocusableRole = (typeof FOCUSABLE_ROLES)[number];

/**
 * The other WAI-ARIA 1.2 roles: a slot may declare them without `focus`.
 * @stable
 */
export type StaticRole =
  | 'alert'
  | 'alertdialog'
  | 'application'
  | 'article'
  | 'banner'
  | 'blockquote'
  | 'caption'
  | 'cell'
  | 'code'
  | 'columnheader'
  | 'complementary'
  | 'contentinfo'
  | 'definition'
  | 'deletion'
  | 'dialog'
  | 'document'
  | 'emphasis'
  | 'feed'
  | 'figure'
  | 'form'
  | 'generic'
  | 'grid'
  | 'group'
  | 'heading'
  | 'img'
  | 'insertion'
  | 'list'
  | 'listbox'
  | 'listitem'
  | 'log'
  | 'main'
  | 'marquee'
  | 'math'
  | 'menu'
  | 'menubar'
  | 'meter'
  | 'navigation'
  | 'none'
  | 'note'
  | 'paragraph'
  | 'presentation'
  | 'progressbar'
  | 'radiogroup'
  | 'region'
  | 'row'
  | 'rowgroup'
  | 'rowheader'
  | 'scrollbar'
  | 'search'
  | 'separator'
  | 'status'
  | 'strong'
  | 'subscript'
  | 'superscript'
  | 'table'
  | 'tablist'
  | 'tabpanel'
  | 'term'
  | 'time'
  | 'timer'
  | 'toolbar'
  | 'tooltip'
  | 'tree'
  | 'treegrid';
