import { dropdownMenuClassNames } from '../../../components/DropdownMenu/classes';

// Its own module, so Select, FilterCascade and DateInput take the classes without the menu.
// The scroll area takes `overscroll-none` on its viewport itself (no `[data-part]` selectors).
const VIEWPORT_TOKEN = '[&_[data-part=viewport]]:overscroll-none';
export const contentClassNames = dropdownMenuClassNames
  .split(' ')
  .filter(token => token !== VIEWPORT_TOKEN)
  .join(' ');
