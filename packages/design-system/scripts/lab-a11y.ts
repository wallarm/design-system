/**
 * X-06: the accessibility of every lab twin next to its DS component, in a real browser: axe, the
 * ARIA snapshot and the pattern's keys of each story they share, at rest and opened, then
 * `BROWSER_SCENARIOS`. Exits 1 when a twin is worse, or differs in a way `ACCEPTED` doesn't list,
 * and 3, with one line on stderr, without a Storybook or Chromium. Every twin at once also writes
 * the report.
 *
 * Usage: pnpm lab:a11y [Twin…], with `pnpm storybook:lab` running (`STORYBOOK_URL`)
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { expect, type Page } from '@playwright/test';
import type { Pattern } from '@wallarm-org/behaviors/testing';

import { axeViolations, openStory, openStorybook } from '../../../scripts/check-axe.mjs';
import { bundle } from '../../behaviors/scripts/bundle';
import { dsFolder, twinOfPath } from './dsFolder';
import { ACCEPTED } from './lab-a11y/accepted';
import { BROWSER_SCENARIOS } from './lab-a11y/scenarios';

interface StoryIndex {
  entries: Record<string, { id: string; name: string; type: string; importPath: string }>;
}

/** A lab story and the DS story of the same name, by id. */
export interface StoryPair {
  twin: string;
  story: string;
  lab: string;
  ds: string;
}

const LAB_COMPONENTS = './src/lab/components/';
/** The twin a story file belongs to (`Radio`, `Table/EditableCell`; FilterInput's `stories/`). */
const twinOf = (importPath: string) =>
  importPath.startsWith(LAB_COMPONENTS)
    ? twinOfPath(importPath.slice(LAB_COMPONENTS.length))
    : undefined;
const basename = (importPath: string) => path.basename(importPath);

/** Every story a lab twin shares with its DS component. */
export function storyPairs(index: StoryIndex): StoryPair[] {
  const stories = Object.values(index.entries).filter(({ type }) => type === 'story');
  return stories.flatMap(({ id, name, importPath }) => {
    const twin = twinOf(importPath);
    const folder = twin && dsFolder(twin);
    const same = stories.filter(
      other => other.name === name && other.importPath.startsWith(`./src/components/${folder}/`),
    );
    // A twin with several story files (FilterInput: `Default` in four of them) pairs by file name.
    const ds = same.find(other => basename(other.importPath) === basename(importPath)) ?? same[0];
    return twin && ds ? [{ twin, story: name, lab: id, ds: ds.id }] : [];
  });
}

const ROOT = path.resolve(import.meta.dirname, '..');
const REPORT = path.resolve(
  ROOT,
  '../../docs/superpowers/specs/2026-12-03-agent-toolkit-phase4/a11y-parity.md',
);
const PAGES = 6;

// Storybook's own toaster, on every page; only the Toast stories are about it.
const TOASTER = '[data-scope=toast][data-part=group]';
// A lab story shows the DS component below its twin, with a caption on each.
const DS_COPY = '[data-testid=ds], [data-testid=lab] > p:first-child, [data-ds-popup]';
const STILL = '* { animation-duration: 0s !important; transition-duration: 0s !important; }';

/** What each twin opens on: focus, or a press on its first button, which says nothing of a popup. */
const OPENS_ON: Record<string, 'focus' | 'button'> = {
  Tooltip: 'focus',
  HoverCard: 'focus',
  Toast: 'button',
  Tour: 'button',
};
const CONTROLS = {
  focus: ':is(a[href], button, [tabindex="0"])',
  button: 'button',
  popup:
    ':is([aria-haspopup]:not([aria-haspopup=false], [aria-expanded=true]), [aria-expanded=false])',
};

/** The APG pattern `checkPattern` holds a twin to; `popup` for one it checks open. */
const PATTERNS: Record<string, { pattern: Pattern; popup?: boolean; first?: string }> = {
  Accordion: { pattern: 'accordion' },
  Checkbox: { pattern: 'checkbox' },
  // One segment: a year takes minutes to step back.
  DateInput: { pattern: 'spinbutton', first: '[role=spinbutton]' },
  DateRangeInput: { pattern: 'spinbutton', first: '[role=spinbutton]' },
  Dialog: { pattern: 'dialog', popup: true, first: '[role=dialog]' },
  Drawer: { pattern: 'dialog', popup: true, first: '[role=dialog]' },
  DropdownMenu: { pattern: 'menu', popup: true, first: '[role=menu]' },
  ImageCropper: { pattern: 'slider' },
  NumberInput: { pattern: 'spinbutton' },
  Popover: { pattern: 'dialog', popup: true, first: '[role=dialog]' },
  Radio: { pattern: 'radio-group' },
  Command: { pattern: 'dialog', popup: true, first: '[role=dialog]' },
  SegmentedControl: { pattern: 'radio-group' },
  SegmentedTabs: { pattern: 'tabs' },
  Select: { pattern: 'combobox' },
  Slider: { pattern: 'slider' },
  Switch: { pattern: 'switch' },
  Tabs: { pattern: 'tabs' },
  TimeInput: { pattern: 'spinbutton', first: '[role=spinbutton]' },
  Tooltip: { pattern: 'tooltip', popup: true, first: '[role=tooltip]' },
  Tour: { pattern: 'alertdialog', popup: true, first: '[role=alertdialog]' },
  TreeView: { pattern: 'tree' },
};

declare global {
  /** What runs in the page once `checks` is in: `patternProblems`, which `checkPattern` throws. */
  var patternProblems: ((root: Element, pattern: Pattern) => Promise<string[]>) | undefined;
}

/** The page's ARIA snapshot, without inert content, which Playwright reads and people can't. */
async function snapshot(page: Page): Promise<string> {
  const inert = await page.evaluateHandle(() => {
    const found = [...document.querySelectorAll('[inert]:not([aria-hidden])')];
    for (const el of found) el.setAttribute('aria-hidden', 'true');
    return found;
  });
  const text = await page.locator('body').ariaSnapshot();
  await inert.evaluate(found => {
    for (const el of found) el.removeAttribute('aria-hidden');
  });
  // The two AgentAvatar meters sample independent frames. Keep their labels and units.
  return text.replaceAll(
    /\d+ fps · \d+\.\d+ ms JS per frame \(max \d+\.\d+\)/g,
    'N fps · N ms JS per frame (max N)',
  );
}

/** Both pages' snapshots once they're equal, or as they are after two seconds. */
async function snapshots(lab: Page, ds: Page): Promise<[string, string]> {
  for (let tries = 0; ; tries++) {
    const [twin, own] = await Promise.all([snapshot(lab), snapshot(ds)]);
    if (twin === own || tries === 12) return [twin, own];
    await lab.waitForTimeout(150);
  }
}

/** Opens what the story opens, and waits for it. `false` when it opens nothing. */
async function open(page: Page, twin: string): Promise<boolean> {
  const on = OPENS_ON[twin] ?? 'popup';
  const control = page
    .locator(`#storybook-root ${CONTROLS[on]}:not(:disabled, [aria-disabled=true]):visible`)
    .first();
  if (!(await control.count())) return false;
  const before = await snapshot(page);
  // Forced: what a press misses under another element is the story's own business.
  await (on === 'focus' ? control.focus() : control.click({ force: true }));
  for (let tries = 0; tries < 20 && (await snapshot(page)) === before; tries++) {
    await page.waitForTimeout(100);
  }
  await page.waitForTimeout(300);
  return true;
}

// One defect breaks another rule on a native control than on an ARIA one.
const SAME_RULE: Record<string, string> = { 'aria-toggle-field-name': 'label' };

async function axe(page: Page): Promise<{ id: string; target: string }[]> {
  const found: { id: string; target: string }[] = await axeViolations(page);
  return found.map(({ id, target }) => ({ id: SAME_RULE[id] ?? id, target }));
}

/** A problem without the elements, names and numbers in it: what DS has too. */
const kindOf = (problem: string) =>
  problem
    .replace(/^.*?: /, '')
    .split(' ')
    .slice(0, 3)
    .join(' ')
    .replace(/\d+/g, 'N');

/** A twin's counts for the report. */
const tally = () => ({ stories: 0, twin: 0, ds: 0, equal: 0, accepted: 0, keys: 0, scenarios: 0 });

async function main(only: string[]): Promise<number> {
  let storybook: Awaited<ReturnType<typeof openStorybook>>;
  try {
    storybook = await openStorybook();
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    return 3;
  }
  const { browser, url } = storybook;
  const index: StoryIndex = storybook.index;
  const asked = (twin: string) => !only.length || only.includes(twin);
  const pairs = storyPairs(index).filter(({ twin }) => asked(twin));
  const unknown = only.filter(twin => !pairs.some(pair => pair.twin === twin));
  if (unknown.length) {
    process.stderr.write(`no story shared with DS: ${unknown.join(', ')}\n`);
    await browser.close();
    return 1;
  }
  const checks = await bundle(
    ROOT,
    `import { patternProblems } from '@wallarm-org/behaviors/testing';
     globalThis.patternProblems = patternProblems;`,
    { externals: [] },
  );

  const rows = new Map(pairs.map(({ twin }) => [twin, tally()]));
  const failures: string[] = [];
  const used = new Set<string>();
  const fail = (key: string, what: string) => {
    failures.push(key);
    process.stdout.write(`FAIL ${key}\n  ${what.trim().replaceAll('\n', '\n  ')}\n`);
  };
  /** Whether `ACCEPTED` lists a difference at `key`. */
  const accepted = (key: string) => {
    if (key in ACCEPTED) used.add(key);
    return key in ACCEPTED;
  };

  /** Opens a story without its animations and what `hide` matches. */
  const openIn = async (page: Page, id: string, hide: string[]) => {
    await openStory(page, url, id);
    // What the DS copy opens at once is in the body (Ark's portal); a lab story starts closed.
    if (hide.includes(DS_COPY)) {
      await page.evaluate(() => {
        for (const el of document.querySelectorAll('body > [data-scope]')) {
          if (el.checkVisibility()) el.setAttribute('data-ds-popup', '');
        }
      });
    }
    const styles = hide.map(selector => `${selector} { display: none !important; }`);
    await page.addStyleTag({ content: [STILL, ...styles].join('\n') });
  };
  const load = async (id: string, hide: string[]) => {
    const page = await browser.newPage();
    await openIn(page, id, hide);
    return page;
  };

  const keys = async (
    page: Page,
    root: string,
    { pattern, first }: { pattern: Pattern; first?: string },
  ) => {
    const target = page.locator(first ? `${first}:visible` : root).first();
    if (!(await target.count())) return;
    await page.addScriptTag({ content: checks });
    return target.evaluate((el, pattern) => {
      if (!globalThis.patternProblems) throw new Error('the pattern checks did not load');
      return globalThis.patternProblems(el, pattern);
    }, pattern);
  };

  /** The report row of a twin. */
  const rowOf = (twin: string) => {
    const row = rows.get(twin);
    if (!row) throw new Error(`no report row for ${twin}`);
    return row;
  };

  async function compare({ twin, story, lab: labId, ds: dsId }: StoryPair) {
    const row = rowOf(twin);
    const loadBoth = () =>
      Promise.all([load(labId, [DS_COPY, TOASTER]), load(dsId, twin === 'Toast' ? [] : [TOASTER])]);
    let [lab, ds] = await loadBoth();
    const close = () => Promise.all([lab.close(), ds.close()]);
    try {
      row.stories++;
      // Reveal Flow shows a splash for two seconds. Both headers must be ready before
      // the rest snapshot, or a fast run skips the search dialog entirely.
      if (twin === 'AppShell' && story === 'Reveal Flow') {
        await Promise.all(
          [lab, ds].map(page =>
            expect(page.getByRole('button', { name: /Search Wallarm/ })).toBeVisible({
              timeout: 15000,
            }),
          ),
        );
      }
      // Comparing two independent streams can match by accident before either finishes.
      if (twin === 'AssistantMessage' && story === 'Markdown Streaming') {
        await Promise.all(
          [lab, ds].map(page =>
            expect(
              page.getByTestId('markdown-streaming--replay').filter({ visible: true }),
            ).toBeEnabled({
              timeout: 30000,
            }),
          ),
        );
      }
      let opened = false;
      for (const state of ['rest', 'open']) {
        const key = `${twin}/${story}/${state}`;
        if (state === 'open') {
          const both = await Promise.all([open(lab, twin), open(ds, twin)]);
          opened = both.includes(true);
          if (!opened) break;
        }
        const [own, theirs] = await snapshots(lab, ds);
        if (own === theirs) row.equal++;
        else if (accepted(key)) row.accepted++;
        else fail(key, `twin:\n${own}\nDS:\n${theirs}`);

        const [found, before] = await Promise.all([axe(lab), axe(ds)]);
        row.twin += found.length;
        row.ds += before.length;
        for (const id of new Set(found.map(violation => violation.id))) {
          const worse = found.filter(violation => violation.id === id);
          if (worse.length > before.filter(violation => violation.id === id).length) {
            fail(key, worse.map(({ target }) => `${id}: ${target}`).join('\n'));
          }
        }
      }

      const pattern = PATTERNS[twin];
      if (!pattern || (pattern.popup && !opened)) return;
      if (opened && !pattern.popup) {
        await close();
        [lab, ds] = await loadBoth();
      }
      const [problems, known] = await Promise.all([
        keys(lab, '[data-testid=lab]', pattern),
        keys(ds, '#storybook-root', pattern),
      ]);
      if (!problems) return;
      row.keys++;
      const kinds = new Set(known?.map(kindOf));
      const worse = problems.filter(problem => !kinds.has(kindOf(problem)));
      const key = `${twin}/${story}/keys`;
      if (worse.length && !accepted(key)) fail(key, worse.join('\n'));
    } finally {
      await close();
    }
  }

  async function scenario(twin: string, play: (typeof BROWSER_SCENARIOS)[string][string]) {
    const page = await browser.newPage();
    const goto = async (story: string) => {
      // `File.stories.tsx/Story` picks one of several story files sharing a story name.
      const [file, name_] = story.includes('.stories.') ? story.split('/') : [undefined, story];
      const entry = Object.values(index.entries).find(
        ({ type, name, importPath }) =>
          type === 'story' &&
          name === name_ &&
          twinOf(importPath) === twin &&
          (!file || basename(importPath) === file),
      );
      if (!entry) throw new Error(`no lab story ${twin}/${story}`);
      await openIn(page, entry.id, [DS_COPY, TOASTER]);
    };
    try {
      await play({ page, expect, goto });
      rowOf(twin).scenarios++;
    } finally {
      await page.close();
    }
  }

  /** Runs the jobs, `PAGES` at a time; one that throws fails. */
  async function run(jobs: [key: string, job: () => Promise<unknown>][]) {
    const queue = jobs.values();
    const worker = async () => {
      for (const [key, job] of queue) await job().catch((error: Error) => fail(key, error.message));
    };
    await Promise.all(Array.from({ length: PAGES }, worker));
  }

  try {
    // The dev server builds a story file when a page first asks for it, and reloads the others.
    const files = new Map<string, string>();
    for (const { lab, ds } of pairs) {
      for (const id of [lab, ds]) files.set(id.slice(0, id.indexOf('--')), id);
    }
    const warm = (id: string) =>
      load(id, []).then(
        page => page.close(),
        () => undefined,
      );
    await run([...files.values()].map(id => [id, () => warm(id)]));
    await run(pairs.map(pair => [`${pair.twin}/${pair.story}`, () => compare(pair)]));
    await run(
      Object.entries(BROWSER_SCENARIOS)
        .filter(([twin]) => asked(twin))
        .flatMap(([twin, titles]) =>
          Object.entries(titles).map(([title, play]) => [
            `${twin}: ${title}`,
            () => scenario(twin, play),
          ]),
        ),
    );
  } finally {
    await browser.close();
  }
  for (const key of Object.keys(ACCEPTED)) {
    if (asked(key.split('/', 1)[0] ?? key) && !used.has(key)) {
      fail(key, 'no difference: remove it from accepted.ts');
    }
  }

  const table = [...rows].map(
    ([twin, row]) =>
      `| ${twin} | ${row.stories} | ${row.twin} / ${row.ds} | ${row.equal} equal, ${row.accepted} accepted | ${PATTERNS[twin] ? `${PATTERNS[twin].pattern}: ${row.keys}` : 'no pattern'} | ${row.scenarios} |`,
  );
  const report = [
    '| Twin | Stories | axe (twin / DS) | ARIA snapshots | Keys | Scenarios |',
    '| --- | ---: | ---: | --- | --- | ---: |',
    ...table,
    '',
  ].join('\n');
  process.stdout.write(`${report}${failures.length} failed\n`);
  if (!only.length) {
    mkdirSync(path.dirname(REPORT), { recursive: true });
    writeFileSync(REPORT, `# Lab twins against DS: accessibility in a real browser\n\n${report}`);
  }
  return failures.length ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2));
}
