// The item, its context and classes are the DS files, re-exported (a native link, no Ark). The
// root swaps the DS Button for the lab Button, and the Minimized popover sits on the behaviors
// popover (through the lab PopoverContent) instead of Ark's.
export {
  TableOfContentsItem,
  type TableOfContentsItemProps,
} from '../../../components/TableOfContents/TableOfContentsItem';
export {
  TableOfContents,
  type TableOfContentsProps,
  type TableOfContentsView,
} from './TableOfContents';
