import { FoundationPairs, type Pair } from './FoundationPairs';

const LIST =
  'flex w-[200px] flex-col overflow-hidden rounded-8 border border-border-primary-light bg-bg-surface-1';
const ROW = 'px-12 py-8 text-sm text-text-primary';
const GROUP = 'flex h-32 w-[216px] items-stretch rounded-8 border bg-bg-surface-1 text-sm';
const ADDON = 'flex items-center border-r border-border-primary-light px-8 text-text-secondary';
const FIELD = 'flex flex-1 items-center px-8 text-text-primary';
const MENU =
  'flex w-[176px] flex-col rounded-12 border border-border-primary-light bg-bg-surface-2 p-4 shadow-md';
const ITEM = 'rounded-6 px-8 py-4 text-sm text-text-primary';

const PAIRS: Pair[] = [
  {
    title: 'Turn the ring inward where it would be cut',
    do: {
      caption: 'Inside overflow-hidden, ring-inset keeps the whole ring in sight.',
      example: (
        <div className={LIST}>
          <span className={ROW}>api.example.com</span>
          <span className={`${ROW} ring-3 ring-focus-primary ring-inset`}>shop.example.com</span>
          <span className={ROW}>pay.example.com</span>
        </div>
      ),
    },
    dont: {
      caption: 'An outer ring is clipped by the container: only scraps of it are left.',
      example: (
        <div className={LIST}>
          <span className={ROW}>api.example.com</span>
          <span className={`${ROW} ring-3 ring-focus-primary`}>shop.example.com</span>
          <span className={ROW}>pay.example.com</span>
        </div>
      ),
    },
  },
  {
    title: 'Ring the whole field, not the input inside it',
    do: {
      caption: 'The ring goes on the wrapper, so the field with its addon reads as one control.',
      example: (
        <div className={`${GROUP} border-border-strong-primary ring-3 ring-focus-primary`}>
          <span className={ADDON}>https://</span>
          <span className={FIELD}>example.com</span>
        </div>
      ),
    },
    dont: {
      caption: 'A ring on the inner input cuts the field in two.',
      example: (
        <div className={`${GROUP} border-border-primary`}>
          <span className={ADDON}>https://</span>
          <span className={`${FIELD} rounded-r-8 ring-3 ring-focus-primary`}>example.com</span>
        </div>
      ),
    },
  },
  {
    title: 'In a menu, the highlighted row is the focus',
    do: {
      caption: 'Arrow keys move a highlight: the row itself shows where you are.',
      example: (
        <div className={MENU}>
          <span className={ITEM}>Edit rule</span>
          <span className={`${ITEM} bg-states-primary-hover`}>Duplicate</span>
          <span className={ITEM}>Archive</span>
        </div>
      ),
    },
    dont: {
      caption: 'A ring on a menu item fights the highlight and crowds its neighbors.',
      example: (
        <div className={MENU}>
          <span className={ITEM}>Edit rule</span>
          <span className={`${ITEM} ring-3 ring-focus-primary`}>Duplicate</span>
          <span className={ITEM}>Archive</span>
        </div>
      ),
    },
  },
];

/** The focus rules that are easier to see than to read, as Do / Don't pairs. */
export function FocusPairs() {
  return <FoundationPairs slot='focus-pairs' pairs={PAIRS} />;
}

FocusPairs.displayName = 'FocusPairs';

// Rspress injects markdown.globalComponents as default imports.
export default FocusPairs;
