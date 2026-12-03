// Tier 1 of `check:component` (R311): one call runs the checks a component
// outside DS owes — its pattern, names, the test-id cascade, where analytics
// land, the conventions rules, and, with a primitive fixture, the server and
// direction checks. It renders through the caller, so it needs no framework.
import { hasAccessibleName, roleOf } from '../kernel/accessibleName';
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
  | 'direction';

/**
 * The props `checkComponent` hands the render function; spread them on the component.
 * @experimental
 */
export interface CheckProps {
  'data-testid': string;
  'data-analytics-id': string;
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
  /** The primitive it's built on, from `fixture()`; runs `server` and `direction`. */
  primitive?: PrimitiveFixture;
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
};

// Inline styles a component may set: geometry it measures, and CSS variables.
const GEOMETRY = new Set(['width', 'height', 'transform', 'top', 'left', 'right', 'bottom']);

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

const isControl = (el: Element) => FOCUSABLE.has(roleOf(el)) || el.matches(NATIVE);

function names(root: Element, drained: string[]) {
  const problems = within(root)
    .filter(el => isControl(el) && !el.closest('[hidden], [aria-hidden="true"], [inert]'))
    .filter(el => !hasAccessibleName(el))
    .map(el => `${tag(el)} has no accessible name; give it aria-label, aria-labelledby or a label`);
  return [...problems, ...drained];
}

function testIds(root: Element, id: string) {
  const problems: string[] = [];
  if (root.getAttribute('data-testid') !== id) {
    problems.push(`the root ${tag(root)} has no data-testid="${id}"; pass it to the root`);
  }
  for (const el of root.querySelectorAll('[data-testid]')) {
    const own = el.getAttribute('data-testid') ?? '';
    if (!own.startsWith(`${id}--`)) {
      problems.push(`data-testid="${own}" on ${tag(el)} doesn't start with "${id}--"`);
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
  const container = pattern && CONTAINER[pattern];
  if (isControl(el) || (container && roleOf(el) === container)) return [];
  return [`data-analytics-id is on ${tag(el)} (wrapper), not on the control`];
}

function conventions(root: Element) {
  const problems: string[] = [];
  if (!root.hasAttribute('data-slot')) {
    problems.push(`the root ${tag(root)} has no data-slot; name it in kebab case`);
  }
  for (const el of within(root)) {
    for (const name of (el.getAttribute('class') ?? '').split(/\s+/).filter(Boolean)) {
      if (name.split(':').includes('dark')) {
        problems.push(`class "${name}" on ${tag(el)}: use a semantic token, not a dark: variant`);
      } else if (/\[#|\b(rgba?|hsla?)\(/.test(name)) {
        problems.push(`class "${name}" on ${tag(el)}: use a design token, not an arbitrary color`);
      }
    }
    const style = (el as HTMLElement).style;
    if (!style) continue;
    for (const property of Array.from(style)) {
      if (!property.startsWith('--') && !GEOMETRY.has(property)) {
        problems.push(
          `inline style "${property}" on ${tag(el)}: only CSS variables and geometry go inline`,
        );
      }
    }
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
 * name, every inner test id starts with it and `--`), `analytics` (`data-analytics-id` lands on
 * the control, or on the composite's container), `conventions` (no `dark:` class, no arbitrary
 * color, no inline style but CSS variables and geometry, a `data-slot` on the root), `pattern`
 * (with `spec.pattern`), and `server` and `direction` (with `spec.primitive`). It reports every
 * problem instead of throwing.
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
  const root = await render({ 'data-testid': id, 'data-analytics-id': `${id}-check` });
  // The name check warns a task after mount (`kernel/nameCheck.ts`): wait one, with the real timer.
  await new Promise(resolve => later(resolve));
  const { pattern, primitive } = spec;
  const runs: Partial<Record<CheckName, () => string[] | Promise<string[]>>> = {
    name: () => names(root, drain()),
    testid: () => testIds(root, id),
    analytics: () => analytics(root, `${id}-check`, pattern),
    conventions: () => conventions(root),
    ...(pattern && {
      pattern: () =>
        patternProblems(root, pattern, { act: spec.act }).catch(error => [messageOf(error)]),
    }),
    ...(primitive && {
      server: () => caught(() => primitive.server()),
      direction: () => caught(() => primitive.direction()),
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

/**
 * The report as one line per check: `PASS|FAIL|SKIP <check>: …`.
 * @experimental
 */
export function formatReport(report: ComponentReport): string {
  return CHECKS.map(check => {
    if (!report.ran.includes(check)) {
      const needs = check === 'pattern' ? 'spec.pattern' : 'spec.primitive';
      return `SKIP ${check}: no ${needs}`;
    }
    const failed = report.problems.filter(problem => problem.check === check);
    return failed.length
      ? `FAIL ${check}: ${failed.map(problem => problem.message).join('; ')}`
      : `PASS ${check}: no problems`;
  }).join('\n');
}
