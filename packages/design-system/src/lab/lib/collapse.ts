// The DS disclosure motion (utils/Collapse: a grid-rows transition), for twins on the behaviors
// `collapsible` panel. The DS classes follow the open state; the lab adds the panel's attributes,
// so its closing runs on `data-closed` before the panel goes `hidden`, and its opening starts from
// `data-starting-style`.

/** DS `Collapse`'s own classes. */
export const COLLAPSE_CLASSES =
  'grid transition-[grid-template-rows] duration-[220ms] ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none';

/** DS `Collapse`'s rows for the open state. */
export const collapseRows = (open: boolean): string =>
  open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]';

/** Lab only: the closed rows keyed on what the panel writes (look parity's `labOnlyClasses`). */
export const COLLAPSE_MOTION = 'data-closed:grid-rows-[0fr] data-starting-style:grid-rows-[0fr]';
