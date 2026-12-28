// Tier 1 of `check:component` (R311): one call runs the checks a component
// outside DS owes — its pattern, names, the test-id cascade, where analytics
// land, the conventions rules, and, with a primitive fixture, the server and
// direction checks. It renders through the caller, so it needs no framework.
import { hasAccessibleName, roleOf } from '../kernel/accessibleName';
import { isKitStyle } from '../kernel/kitStyles';
import { FOCUSABLE_ROLES } from '../kernel/roles';
import { type Pattern, type PatternOptions, patternProblems } from './checkPattern';
import type { PrimitiveFixture } from './fixture';
import { collectNameWarnings } from './nameWarnings';

/** @experimental */
export type CheckName =
  | 'pattern'
  | 'name'
  | 'testid'
  | 'analytics'
  | 'conventions'
  | 'server'
  | 'direction'
  | 'parts';

/**
 * The props `checkComponent` hands the render function; spread them on the component.
 * @experimental
 */
export interface CheckProps {
  'data-testid': string;
  'data-analytics-id': string;
}

/**
 * The props `checkComponent` hands a part's render function; spread them on the part.
 * @experimental
 */
export interface PartCheckProps {
  'data-analytics-id': string;
  className: string;
  ref: (element: Element | null) => void;
}

/** @experimental */
export interface ComponentSpec {
  /** The component's name; its kebab case is the test id (`DatePicker` → `date-picker`). */
  name: string;
  /** The WAI-ARIA pattern `checkPattern` holds it to; without one, `pattern` is skipped. */
  pattern?: Pattern;
  /** Substrings; a problem of any check containing one is dropped. */
  exempt?: readonly string[];
  /** React Testing Library's `act`, for the pattern's key presses. */
  act?: PatternOptions['act'];
  /**
   * Testing Library's `cleanup`, run before the `direction` check and before each part's render.
   * Pass it when the render opens a modal, a menu or another popup: what stays open makes what
   * mounts after it inert, or answers the part's query in its place.
   */
  cleanup?: () => void;
  /** The primitive it's built on, from `fixture()`; runs `server`, and `direction` when it has horizontal keys. */
  primitive?: PrimitiveFixture;
  /**
   * Each exported part but the root, by its name (`RatingStar`): render it inside the root as a
   * consumer would — spread `root` on the root, `part` on the part — and return the root. Runs
   * `parts`, which also holds the root to forwarding `className` and `ref`; an empty map is skipped.
   */
  parts?: Record<
    string,
    (
      root: CheckProps & Pick<PartCheckProps, 'className' | 'ref'>,
      part: PartCheckProps,
    ) => Element | Promise<Element>
  >;
}

/** @experimental */
export interface ComponentReport {
  ok: boolean;
  problems: { check: CheckName; message: string }[];
  ran: CheckName[];
}

const CHECKS: readonly CheckName[] = [
  'name',
  'testid',
  'analytics',
  'conventions',
  'pattern',
  'server',
  'direction',
  'parts',
];

// The timer as the module loaded, so a test's fake timers never hold the check back.
const later = globalThis.setTimeout;

const FOCUSABLE: ReadonlySet<string> = new Set(FOCUSABLE_ROLES);
const NATIVE = 'input:not([type=hidden]), select, textarea, button, a[href]';

// The APG container a composite's analytics may sit on: the element its keys drive.
const CONTAINER: Partial<Record<Pattern, string>> = {
  listbox: 'listbox',
  menu: 'menu',
  menubar: 'menubar',
  tabs: 'tablist',
  'radio-group': 'radiogroup',
  toolbar: 'toolbar',
  tree: 'tree',
  dialog: 'dialog',
  alertdialog: 'alertdialog',
  'toggle-group': 'group',
  grid: 'grid',
};
// A treegrid has no `checkPattern` pattern yet, but its keys drive its cells all the same.
const CONTAINERS: ReadonlySet<string> = new Set([...Object.values(CONTAINER), 'treegrid']);

const kebab = (name: string) =>
  name
    .trim()
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[\s_]+/g, '-')
    .toLowerCase();

const tag = (el: Element) => {
  const type = el.localName === 'input' ? el.getAttribute('type') : null;
  return `<${el.localName}${type ? ` type="${type}"` : ''}>`;
};

const within = (root: Element) => [root, ...root.querySelectorAll('*')];

// Hidden from assistive technology: no control there needs a name or a test id.
const HIDDEN = '[hidden], [aria-hidden="true"], [inert]';
// A separator that takes focus is a splitter's control (APG window splitter).
const SPLITTER = '[role="separator"][tabindex]';
const isControl = (el: Element) =>
  FOCUSABLE.has(roleOf(el)) || el.matches(NATIVE) || el.matches(SPLITTER);

function names(roots: Element[], drained: string[]) {
  const problems = roots
    .flatMap(within)
    .filter(el => isControl(el) && !el.closest(HIDDEN))
    .filter(el => !hasAccessibleName(el))
    .map(el => `${tag(el)} has no accessible name; give it aria-label, aria-labelledby or a label`);
  return [...problems, ...drained];
}

function testIds(root: Element, popups: Element[], id: string) {
  const problems: string[] = [];
  if (root.getAttribute('data-testid') !== id) {
    problems.push(`the root ${tag(root)} has no data-testid="${id}"; pass it to the root`);
  }
  const seen = new Map<string, number>();
  const inner = [...root.querySelectorAll('*'), ...popups.flatMap(within)];
  for (const el of inner) {
    const own = el.getAttribute('data-testid');
    if (own === null) continue;
    seen.set(own, (seen.get(own) ?? 0) + 1);
    if (!own.startsWith(`${id}--`)) {
      problems.push(`data-testid="${own}" on ${tag(el)} doesn't start with "${id}--"`);
    }
  }
  for (const el of inner) {
    if (isControl(el) && !el.hasAttribute('data-testid') && !el.closest(HIDDEN)) {
      problems.push(`${tag(el)} has no data-testid; derive it from the root's ("${id}--…")`);
    }
  }
  for (const [own, count] of seen) {
    if (count > 1) {
      problems.push(
        `data-testid="${own}" is on ${count} elements; add the key to each repeated part`,
      );
    }
  }
  return problems;
}

function analytics(root: Element, id: string, pattern: Pattern | undefined) {
  // A popup may render its content elsewhere, so look in the whole document.
  const selector = `[data-analytics-id="${id}"]`;
  const el = root.matches(selector)
    ? root
    : (root.querySelector(selector) ?? root.ownerDocument.querySelector(selector));
  if (!el) return [`data-analytics-id="${id}" is on no element; spread it on the control`];
  const role = roleOf(el);
  if (isControl(el) || (pattern && role === CONTAINER[pattern])) return [];
  if (el === root && CONTAINERS.has(role)) {
    const controls = within(el).filter(part => isControl(part) && !part.closest(HIDDEN));
    // A group around one control, or one field and its buttons (a stepper's, or a password's
    // show toggle), is a wrapper: the field holds the value people change. A set of two or more
    // toggle buttons holds values of its own, so each counts as a field.
    const fields = controls.filter(part => roleOf(part) !== 'button').length;
    const toggles = controls.filter(
      part => roleOf(part) === 'button' && part.hasAttribute('aria-pressed'),
    ).length;
    const single = controls.length === 1 || fields + (toggles > 1 ? toggles : 0) === 1;
    if (role !== 'group' || !single) return [];
  }
  return [`data-analytics-id is on ${tag(el)} (wrapper), not on the control`];
}

const COLOR_UTILITY =
  '(?:bg|text|border(?:-[xytrblse])?|ring(?:-offset)?|outline|fill|stroke|from|via|to|divide|decoration|caret|accent|placeholder|shadow)';
/** A hex or a color function in an arbitrary value: `text-[#f00]`. */
const ARBITRARY_COLOR = /\[#|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb|color)\(/i;
/** A word in one, which may name a color: `bg-[red]`, but not `outline-[none]`. */
const ARBITRARY_WORD = new RegExp(
  `${COLOR_UTILITY}-\\[(?!(?:transparent|currentcolor|inherit|initial|unset|revert)\\])([a-z]+)\\]`,
  'i',
);

// The browser knows every color name: a style keeps only a value that parses.
function isColorName(word: string | undefined) {
  if (!word) return false;
  const { style } = document.createElement('i');
  style.color = word;
  return style.color !== '';
}
/** A Tailwind palette color (`bg-red-500`, `text-white`) where a semantic token (`bg-bg-*`) belongs. */
const PALETTE_COLOR = new RegExp(
  `^!?${COLOR_UTILITY}-(?:white|black|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\\d{2,3})(?:/\\d+)?$`,
);

function conventions(root: Element, popups: Element[]) {
  const problems: string[] = [];
  const slot = root.getAttribute('data-slot');
  if (slot === null) {
    problems.push(`the root ${tag(root)} has no data-slot; name it in kebab case`);
  } else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slot)) {
    problems.push(
      `the root's data-slot "${slot}" is not kebab case: name the primitive like 'tag-picker'`,
    );
  }
  for (const el of [root, ...popups].flatMap(within)) {
    for (const name of (el.getAttribute('class') ?? '').split(/\s+/).filter(Boolean)) {
      if (name.split(':').includes('dark')) {
        problems.push(`class "${name}" on ${tag(el)}: use a semantic token, not a dark: variant`);
      } else if (ARBITRARY_COLOR.test(name) || isColorName(ARBITRARY_WORD.exec(name)?.[1])) {
        problems.push(`class "${name}" on ${tag(el)}: use a design token, not an arbitrary color`);
      } else if (PALETTE_COLOR.test(name.split(':').pop() ?? '')) {
        problems.push(`class "${name}" on ${tag(el)}: use a semantic token, not a palette color`);
      }
    }
    const style = el instanceof HTMLElement || el instanceof SVGElement ? el.style : undefined;
    if (!style) continue;
    for (const property of Array.from(style)) {
      if (!isKitStyle(property)) {
        problems.push(
          `inline style "${property}" on ${tag(el)}: only CSS variables and the styles behaviors writes go inline`,
        );
      }
    }
  }
  return problems;
}

async function partProblems(
  id: string,
  parts: NonNullable<ComponentSpec['parts']>,
  cleanup: (() => void) | undefined,
) {
  const problems: string[] = [];
  const rootKey = `${id}-root-check`;
  let rootChecked = false;
  for (const [name, render] of Object.entries(parts)) {
    const key = `${kebab(name)}-check`;
    const refs: Element[] = [];
    const ref = (el: Element | null) => {
      if (el) refs.push(el);
    };
    cleanup?.();
    const root = await render(
      { 'data-testid': id, 'data-analytics-id': `${id}-check`, className: rootKey, ref },
      { 'data-analytics-id': key, className: key, ref },
    );
    if (!rootChecked) {
      rootChecked = true;
      // The root forwards what a part does: the consumer composes and styles both.
      const rootEl = root.classList.contains(rootKey)
        ? root
        : root.ownerDocument.querySelector(`.${rootKey}`);
      if (!rootEl) {
        problems.push("the root: the consumer's className isn't on it; merge it with cn");
      } else {
        if (rootEl.classList.length < 2) {
          problems.push(
            `the root ${tag(rootEl)} has no classes of its own; style it from the recipes`,
          );
        }
        if (!refs.includes(rootEl)) {
          problems.push(`the root: ref doesn't reach ${tag(rootEl)}; pass it on`);
        }
      }
    }
    const selector = `[data-analytics-id="${key}"]`;
    const el = root.querySelector(selector) ?? root.ownerDocument.querySelector(selector);
    if (!el) {
      problems.push(`${name}: data-analytics-id is on no element; spread the props it doesn't own`);
      continue;
    }
    const at = `${name}: ${tag(el)}`;
    if (!el.hasAttribute('data-slot')) {
      problems.push(`${at} has no data-slot; build it with createParts or usePart`);
    }
    const testId = el.getAttribute('data-testid');
    if (!testId?.startsWith(`${id}--`)) {
      problems.push(`${at} has data-testid="${testId ?? ''}"; derive it with useTestId`);
    }
    const classes = (el.getAttribute('class') ?? '').split(/\s+/).filter(Boolean);
    if (!classes.includes(key)) {
      problems.push(`${name}: the consumer's className isn't on ${tag(el)}; merge it with cn`);
    } else if (classes.length < 2) {
      problems.push(`${at} has no classes of its own; style it from the recipes`);
    }
    if (!refs.includes(el)) problems.push(`${name}: ref doesn't reach ${tag(el)}; pass it on`);
  }
  return problems;
}

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

async function caught(run: () => unknown): Promise<string[]> {
  try {
    await run();
    return [];
  } catch (error) {
    return [messageOf(error)];
  }
}

/**
 * Renders a component through `render(extra)` — spread `extra` on it, return its root element —
 * and runs every check that applies: `name`, `testid` (the root has `data-testid` = the kebab
 * name, every inner test id starts with it and `--`, no two elements share one, every control has one), `analytics` (`data-analytics-id` lands on
 * the control, on the composite's container, or on a `role="group"` root of several controls, not of one field and its buttons), `conventions` (no `dark:` class, no arbitrary
 * or palette color, no inline style but CSS variables and the position and size styles behaviors writes on its parts
 * — `kernel/kitStyles.ts` — and a kebab-case `data-slot` on the root), `pattern` (with `spec.pattern`), `server` and `direction` (with `spec.primitive`), and
 * `parts` (with `spec.parts`: each part forwards `data-analytics-id`, `className` and `ref` to an
 * element with a `data-slot`, a test id derived from the root's and classes of its own, and the root
 * forwards `className` and `ref`). It reports every
 * problem instead of throwing. An open popup's parts in a `Portal` are checked as the component's own.
 *
 * @example
 * const report = await checkComponent(
 *   extra => render(<Rating {...extra} />).container.firstElementChild as Element,
 *   { name: 'Rating', pattern: 'radio-group', act },
 * );
 * expect(report.ok, formatReport(report)).toBe(true);
 *
 * @experimental
 */
export async function checkComponent(
  render: (extra: CheckProps) => Element | Promise<Element>,
  spec: ComponentSpec,
): Promise<ComponentReport> {
  const id = kebab(spec.name);
  const drain = collectNameWarnings();
  drain();
  const before = new Set(document.body.children);
  const root = await render({ 'data-testid': id, 'data-analytics-id': `${id}-check` });
  // The name check warns a task after mount (`kernel/nameCheck.ts`): wait one, with the real timer.
  await new Promise(resolve => later(resolve));
  // A popup's parts land on the body, beside the element the component rendered into.
  const popups = [...document.body.children].filter(
    el => !before.has(el) && el.hasAttribute('data-slot') && !el.contains(root),
  );
  const { pattern, primitive } = spec;
  const runs: Partial<Record<CheckName, () => string[] | Promise<string[]>>> = {
    name: () => names([root, ...popups], drain()),
    testid: () => testIds(root, popups, id),
    analytics: () => analytics(root, `${id}-check`, pattern),
    conventions: () => conventions(root, popups),
    ...(pattern && {
      pattern: () =>
        patternProblems(root, pattern, { act: spec.act }).catch(error => [messageOf(error)]),
    }),
    ...(primitive && { server: () => caught(() => primitive.server()) }),
    ...(primitive?.keys.length && {
      direction: () =>
        caught(() => {
          spec.cleanup?.();
          return primitive.direction();
        }),
    }),
    // An empty map lists no part: a component with nothing to compose is skipped, not passed.
    ...(spec.parts &&
      Object.keys(spec.parts).length > 0 && {
        parts: () => partProblems(id, spec.parts ?? {}, spec.cleanup),
      }),
  };
  const exempt = spec.exempt ?? [];
  const report: ComponentReport = { ok: true, problems: [], ran: [] };
  for (const check of CHECKS) {
    const run = runs[check];
    if (!run) continue;
    report.ran.push(check);
    for (const message of await run()) {
      if (!exempt.some(part => message.includes(part))) report.problems.push({ check, message });
    }
  }
  report.ok = report.problems.length === 0;
  return report;
}

const NEEDS: Partial<Record<CheckName, string>> = {
  pattern: 'spec.pattern',
  server: 'spec.primitive',
  direction: 'horizontal keys in spec.primitive',
  parts: 'spec.parts',
};

/**
 * The report as one line per check: `PASS|FAIL|SKIP <check>: …`.
 * @experimental
 */
export function formatReport(report: ComponentReport): string {
  return CHECKS.map(check => {
    if (!report.ran.includes(check)) {
      return `SKIP ${check}: no ${NEEDS[check]}`;
    }
    const failed = report.problems.filter(problem => problem.check === check);
    return failed.length
      ? `FAIL ${check}: ${failed.map(problem => problem.message).join('; ')}`
      : `PASS ${check}: no problems`;
  }).join('\n');
}
