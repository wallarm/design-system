// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// Checks a rendered widget against its WAI-ARIA pattern, the way a keyboard
// and screen reader user would meet it: roles, states and references first,
// then the pattern's keys, pressed from the focused element. Every problem
// is collected and thrown in one error. The invariants a key fuzzer would
// hold widgets to, pressed one key at a time.
import { type Act, createContext, type PatternContext, stopped } from './patternContext';
import {
  accordion,
  checkbox,
  disclosure,
  slider,
  spinbutton,
  switchPattern,
  windowSplitter,
} from './patternControls';
import { grid } from './patternGrid';
import { listbox, menubar, radioGroup, tabs, toolbar, tree } from './patternLists';
import { alertdialog, combobox, dialog, menu, tooltip } from './patternPopups';
import { toggleGroup } from './patternToggleGroup';

/**
 * A WAI-ARIA Authoring Practices pattern, by its APG name.
 * @experimental
 */
export type Pattern =
  | 'listbox'
  | 'menu'
  | 'menubar'
  | 'tabs'
  | 'radio-group'
  | 'toolbar'
  | 'tree'
  | 'dialog'
  | 'alertdialog'
  | 'disclosure'
  | 'accordion'
  | 'combobox'
  | 'slider'
  | 'spinbutton'
  | 'switch'
  | 'checkbox'
  | 'tooltip'
  | 'window-splitter'
  | 'grid'
  /** Not an APG pattern: toggle buttons (`aria-pressed`) in a `role="group"`, roving like a toolbar. */
  | 'toggle-group';

const checks: Partial<Record<Pattern, (context: PatternContext) => Promise<void>>> = {
  listbox,
  menu,
  menubar,
  tabs,
  'radio-group': radioGroup,
  toolbar,
  tree,
  dialog,
  alertdialog,
  disclosure,
  accordion,
  combobox,
  slider,
  spinbutton,
  switch: switchPattern,
  checkbox,
  tooltip,
  'window-splitter': windowSplitter,
  grid,
  'toggle-group': toggleGroup,
};

/** @experimental */
export interface PatternOptions {
  /** Substrings; a problem containing any of them is dropped. */
  exempt?: readonly string[];
  /**
   * Runs every key press and focus move, with what it schedules, inside it.
   * Pass React Testing Library's `act` so React flushes the updates they cause.
   */
  act?: Act;
}

/**
 * Where this checker is stricter than the APG's letter; pass to `exempt` to follow the APG exactly.
 * The Home/End substrings match every pattern's Home/End problem, so exempting them also drops
 * Home/End problems in a menu, menubar and tree, not only in a listbox, tabs and a toolbar.
 * @experimental
 */
export const STRICTER_THAN_APG: readonly string[] = [
  'Home should move focus to the first',
  'End should move focus to the last',
  'has no aria-modal="true"',
  'has no accessible name; give it aria-label or aria-labelledby (APG tabs)',
];

/**
 * Runs the pattern's checks and returns every problem found, minus `options.exempt`.
 * @stable
 */
export async function patternProblems(
  root: Element,
  pattern: Pattern,
  options: PatternOptions = {},
): Promise<string[]> {
  const check = checks[pattern];
  if (!check) {
    throw new Error(
      `checkPattern doesn't support "${pattern}" yet. It supports ${Object.keys(checks).join(', ')}.`,
    );
  }
  const context = createContext(root, options.act);
  context.checkReferences();
  try {
    await check(context);
  } catch (error) {
    if (error !== stopped) {
      throw error;
    }
  }
  const exempt = options.exempt ?? [];
  return [...context.problems].filter(problem => !exempt.some(part => problem.includes(part)));
}

/**
 * Checks a rendered widget against its WAI-ARIA pattern, and throws one
 * error that lists every problem, each with its element and rule, or returns
 * nothing when there are none. `root` is the widget's element or one around
 * it; a popup's trigger finds a popup rendered elsewhere through its
 * `aria-controls`. A popup nothing names that way, like a context menu or a
 * viewer a thumbnail opens, is checked as `root` itself. Open a menu, a
 * dialog or a tooltip before checking it.
 *
 * It checks roles, required states, names and id references, one tab stop
 * per composite, then drives the pattern's keys from the focused element:
 * arrows (by `aria-orientation`, swapped right to left), Home and End,
 * typeahead, Escape, Enter and Space. After every key, focus must not fall to
 * the body or land in `aria-hidden` or `inert` content. It puts focus and
 * state back where it can; a menu check presses Enter on an item, which runs
 * its action.
 *
 * A combobox whose list shows before the check in the same layer as its input,
 * like a command palette's, counts as always open, so its open and close keys
 * aren't checked. A list in its own popover or dialog is a popup.
 *
 * It holds widgets to more than the APG's letter in three places: Home and
 * End are required in a listbox, tabs and a toolbar, where the APG makes them
 * optional; a modal dialog, one that makes the page behind it inert, needs
 * `aria-modal="true"`; and a tablist needs a name.
 *
 * @stable
 */
export async function checkPattern(
  root: Element,
  pattern: Pattern,
  options?: PatternOptions,
): Promise<void> {
  const problems = await patternProblems(root, pattern, options);
  if (!problems.length) {
    return;
  }
  const count = `${problems.length} problem${problems.length === 1 ? '' : 's'}`;
  throw new Error(
    `checkPattern found ${count} with the ${pattern} pattern:\n${problems.map(problem => `- ${problem}`).join('\n')}`,
  );
}
